package tn.esprit.prestations.dto;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.qrcode.QRCodeWriter;
import tn.esprit.prestations.entity.ReservationPrestation;
import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;

public record Billet(String code, String png, String texte, String document) {
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("EEEE d MMMM yyyy 'à' HH:mm", Locale.FRENCH);
    private static final Color BLEU = new Color(0x103D59);
    private static final Color VERT = new Color(0x00786D);

    private static String ligne(String valeur) {
        return valeur == null ? "" : valeur.replaceAll("[\\p{C}\\p{Z}\\s]+", " ").strip();
    }

    // Le QR récapitule la réservation au moment du téléchargement.
    public static Billet creer(ReservationPrestation r) {
        var p = r.getPrestation();
        String titre = ligne(p.getTitre());
        String lieu = ligne(p.getRendezVous());
        String date = DATE.format(r.debut()) + " (Tunis)";
        String groupe = r.getNombrePlaces() + (r.getNombrePlaces() == 1 ? " place" : " places");
        if (r.getDureeMinutes() != null) groupe += "  ·  " + r.getDureeMinutes() + " min";
        if (r.getPrixUnitaire() != null)
            groupe += "  ·  " + r.getPrixUnitaire().multiply(BigDecimal.valueOf(r.getNombrePlaces())).toPlainString() + " TND";
        String reference = "Réf. " + r.getCodeEntree().replaceAll("(.{5})(?!$)", "$1 ");
        String texte = "MarahbeBik • Billet de prestation\n" + titre + "\n" + date +
                (lieu.isEmpty() ? "" : "\nRendez-vous · " + lieu) + "\n" + groupe + "\n" + reference;
        try {
            var m = new QRCodeWriter().encode(texte, BarcodeFormat.QR_CODE, 720, 720,
                    Map.of(EncodeHintType.CHARACTER_SET,"UTF-8", EncodeHintType.MARGIN,4));
            var qr = new BufferedImage(m.getWidth(), m.getHeight(), BufferedImage.TYPE_INT_RGB);
            for (int y = 0; y < m.getHeight(); y++) for (int x = 0; x < m.getWidth(); x++)
                qr.setRGB(x, y, m.get(x,y) ? 0x0A2436 : 0xFFFFFF);
            return new Billet(r.getCodeEntree(), encoder(qr), texte, document(qr, titre, date, lieu, groupe, reference));
        } catch (WriterException | IOException e) {
            throw new IllegalStateException("Billet indisponible.", e);
        }
    }

    private static String encoder(BufferedImage image) throws IOException {
        var flux = new ByteArrayOutputStream();
        ImageIO.write(image, "png", flux);
        return Base64.getEncoder().encodeToString(flux.toByteArray());
    }

    private static int paragraphe(Graphics2D g, String texte, int y, int taille, int style) {
        g.setFont(new Font(Font.SANS_SERIF, style, taille));
        var metriques = g.getFontMetrics();
        while (!texte.isEmpty()) {
            int fin = texte.length();
            while (fin > 1 && metriques.stringWidth(texte.substring(0,fin)) > 840)
                fin = texte.offsetByCodePoints(fin,-1);
            if (fin < texte.length() && texte.lastIndexOf(' ',fin) > 0) fin = texte.lastIndexOf(' ',fin);
            g.drawString(texte.substring(0,fin),60,y);
            y += metriques.getHeight();
            texte = texte.substring(fin).stripLeading();
        }
        return y;
    }

    private static String document(BufferedImage qr, String titre, String date, String lieu,
                                   String groupe, String reference) throws IOException {
        var page = new BufferedImage(960, 3200, BufferedImage.TYPE_INT_RGB);
        var g = page.createGraphics();
        int bas;
        try {
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setColor(Color.WHITE);
            g.fillRect(0,0,960,3200);
            g.setColor(BLEU);
            g.fillRect(0,0,960,142);
            g.setColor(Color.WHITE);
            paragraphe(g,"MarahbeBik    /    BILLET DE PRESTATION",87,34,Font.BOLD);
            g.setColor(BLEU);
            int y = paragraphe(g,titre,222,44,Font.BOLD);
            y = paragraphe(g,date,y+12,32,Font.PLAIN);
            if (!lieu.isEmpty()) y = paragraphe(g,"Rendez-vous · " + lieu,y+12,30,Font.PLAIN);
            g.setColor(VERT);
            y = paragraphe(g,groupe,y+14,32,Font.BOLD);
            g.drawImage(qr,120,y,null);
            g.setColor(BLEU);
            y = paragraphe(g,reference,y+754,26,Font.PLAIN);
            bas = paragraphe(g,"Statut à jour dans Mes prestations",y+18,26,Font.PLAIN);
        } finally { g.dispose(); }
        return encoder(page.getSubimage(0,0,960,bas+24));
    }
}
