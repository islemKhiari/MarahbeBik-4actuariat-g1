import json
import logging
import threading

from app.service.recommandation_service import RecommandationService

logger = logging.getLogger(__name__)

# Memes constantes que dans MS1 (RabbitMQConfig.java)
EXCHANGE = "marhbabiik.events"
DLX = "marhbabiik.dlx"
QUEUE = "hebergement.recommandation.queue"
DLQ = "hebergement.recommandation.queue.dlq"
RK_MAISON_SUPPRIMEE = "maison.supprimee"
RK_CHAMBRE_SUPPRIMEE = "chambre.supprimee"


def valider_evenement(event):
    if not isinstance(event, dict):
        raise ValueError("Evenement de suppression hebergement invalide")

    event_id = event.get("eventId")
    event_type = event.get("eventType")
    maison_id = event.get("maisonId")

    if (
        not event_id
        or not isinstance(maison_id, int)
        or isinstance(maison_id, bool)
        or maison_id <= 0
        or event_type not in ("MAISON_SUPPRIMEE", "CHAMBRE_SUPPRIMEE")
    ):
        raise ValueError("Evenement de suppression hebergement invalide")


def traiter_evenement(event, session_factory):
    """Traite un evenement MAISON_SUPPRIMEE / CHAMBRE_SUPPRIMEE recu de MS1."""
    valider_evenement(event)
    event_type = event["eventType"]
    maison_id = event["maisonId"]
    chambre_id = event.get("chambreId")

    if event_type == "CHAMBRE_SUPPRIMEE":
        logger.info(
            "Chambre %s supprimee (maison %s) : aucune recommandation liee directement a une chambre",
            chambre_id,
            maison_id,
        )
        return 0

    with session_factory() as db:
        try:
            nombre = RecommandationService(db).delete_by_hebergement_id(maison_id)
        except Exception:
            db.rollback()
            raise

    logger.info("Maison %s supprimee : %s recommandation(s) retiree(s)", maison_id, nombre)
    return nombre


class HebergementConsumer:
    """Consumer RabbitMQ qui retire les recommandations d'une maison supprimee (MS1 -> MS5)."""

    def __init__(self, settings, session_factory):
        self.settings = settings
        self.session_factory = session_factory
        self._stop = threading.Event()
        self._thread = None

    def start(self):
        if self._thread is not None:
            return
        self._stop.clear()
        self._thread = threading.Thread(target=self._run, name="rabbitmq-hebergement", daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()
        if self._thread is not None:
            self._thread.join(timeout=5)
            self._thread = None

    def _run(self):
        try:
            import pika
        except ImportError:
            logger.error("RabbitMQ: package 'pika' manquant (pip install -r requirements.txt)")
            return

        credentials = pika.PlainCredentials(self.settings.rabbitmq_username, self.settings.rabbitmq_password)
        params = pika.ConnectionParameters(
            host=self.settings.rabbitmq_host,
            port=self.settings.rabbitmq_port,
            credentials=credentials,
            heartbeat=60,
        )

        while not self._stop.is_set():
            connection = None
            try:
                connection = pika.BlockingConnection(params)
                channel = connection.channel()
                self._declarer_topologie(channel)
                channel.basic_qos(prefetch_count=1)
                channel.basic_consume(queue=QUEUE, on_message_callback=self._on_message, auto_ack=False)
                logger.info("RabbitMQ: ecoute active sur [%s]", QUEUE)

                while not self._stop.is_set():
                    connection.process_data_events(time_limit=1)
            except Exception as exc:
                if not self._stop.is_set():
                    logger.warning("RabbitMQ inaccessible: %s", exc)
                    self._stop.wait(5)
            finally:
                if connection is not None and connection.is_open:
                    connection.close()

    def _declarer_topologie(self, channel):
        channel.exchange_declare(exchange=EXCHANGE, exchange_type="topic", durable=True)
        channel.exchange_declare(exchange=DLX, exchange_type="direct", durable=True)
        channel.queue_declare(queue=DLQ, durable=True)
        channel.queue_bind(queue=DLQ, exchange=DLX, routing_key=DLQ)
        channel.queue_declare(
            queue=QUEUE,
            durable=True,
            arguments={
                "x-dead-letter-exchange": DLX,
                "x-dead-letter-routing-key": DLQ,
            },
        )
        channel.queue_bind(queue=QUEUE, exchange=EXCHANGE, routing_key=RK_MAISON_SUPPRIMEE)
        channel.queue_bind(queue=QUEUE, exchange=EXCHANGE, routing_key=RK_CHAMBRE_SUPPRIMEE)

    def _on_message(self, channel, method, properties, body):
        try:
            event = json.loads(body.decode("utf-8"))
            logger.info("Evenement RabbitMQ hebergement recu : %s", event)
            traiter_evenement(event, self.session_factory)
            channel.basic_ack(delivery_tag=method.delivery_tag)
        except Exception as exc:
            logger.error("Echec traitement evenement hebergement (envoye en DLQ): %s", exc)
            channel.basic_nack(delivery_tag=method.delivery_tag, requeue=False)
