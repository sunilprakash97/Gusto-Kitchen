package com.restaurant.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class ReservationKafkaTopicConfig {

    @Bean
    public NewTopic reservationSlotCommandsTopic(
            @Value("${restaurant.kafka.reservation-slot-commands-topic}") String name,
            @Value("${restaurant.kafka.reservation-topic-partitions:6}") int partitions,
            @Value("${restaurant.kafka.reservation-topic-replication-factor:1}") short replicationFactor) {
        return TopicBuilder.name(name).partitions(partitions).replicas(replicationFactor).build();
    }

    @Bean
    public NewTopic reservationPlacementResultTopic(
            @Value("${restaurant.kafka.reservation-placement-result-topic}") String name,
            @Value("${restaurant.kafka.reservation-topic-partitions:6}") int partitions,
            @Value("${restaurant.kafka.reservation-topic-replication-factor:1}") short replicationFactor) {
        return TopicBuilder.name(name).partitions(partitions).replicas(replicationFactor).build();
    }
}
