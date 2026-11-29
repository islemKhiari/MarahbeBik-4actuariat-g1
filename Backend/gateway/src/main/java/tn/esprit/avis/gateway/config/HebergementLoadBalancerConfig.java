package tn.esprit.avis.gateway.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.loadbalancer.core.RandomLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ReactorLoadBalancer;
import org.springframework.cloud.loadbalancer.core.ServiceInstanceListSupplier;
import org.springframework.cloud.loadbalancer.support.LoadBalancerClientFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;

// Pas de @Configuration ici : cette classe ne doit s'appliquer qu'à MS1
public class HebergementLoadBalancerConfig {

    private static final Logger log =
            LoggerFactory.getLogger(HebergementLoadBalancerConfig.class);

    @Bean
    public ReactorLoadBalancer<ServiceInstance> randomLoadBalancer(
            Environment environment,
            LoadBalancerClientFactory factory) {

        String name = environment.getProperty(
                LoadBalancerClientFactory.PROPERTY_NAME);

        log.info("RandomLoadBalancer active pour le service : {}", name);

        return new RandomLoadBalancer(
                factory.getLazyProvider(
                        name, ServiceInstanceListSupplier.class),
                name);
    }
}