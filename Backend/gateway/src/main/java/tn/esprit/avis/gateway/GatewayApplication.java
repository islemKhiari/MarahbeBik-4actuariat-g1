package tn.esprit.avis.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClient;
import org.springframework.cloud.loadbalancer.annotation.LoadBalancerClients;
import tn.esprit.avis.gateway.config.HebergementLoadBalancerConfig;
import tn.esprit.avis.gateway.config.PrestationsLoadBalancerConfig;
import tn.esprit.avis.gateway.config.ReservationLoadBalancerConfig;

@SpringBootApplication
@EnableDiscoveryClient
@LoadBalancerClients({
        @LoadBalancerClient(name = "PRESTATIONS", configuration = PrestationsLoadBalancerConfig.class),
        @LoadBalancerClient(name = "MS1-HEBERGEMENT", configuration = HebergementLoadBalancerConfig.class),
        @LoadBalancerClient(name = "ms2-reservation", configuration = ReservationLoadBalancerConfig.class)
})
public class GatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(GatewayApplication.class, args);
    }

}
