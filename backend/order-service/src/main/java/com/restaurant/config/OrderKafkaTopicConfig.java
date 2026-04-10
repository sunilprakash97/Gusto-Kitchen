package com.restaurant.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class OrderKafkaTopicConfig {

    @Bean
    public NewTopic orderEventsTopic(
            @Value("${restaurant.kafka.order-topic}") String name,
            @Value("${restaurant.kafka.order-topic-partitions:6}") int partitions,
            @Value("${restaurant.kafka.order-topic-replication-factor:1}") short replicationFactor) {
        return TopicBuilder.name(name).partitions(partitions).replicas(replicationFactor).build();
    }

    @Bean
    public NewTopic orderPlacementTopic(
            @Value("${restaurant.kafka.order-placement-topic}") String name,
            @Value("${restaurant.kafka.order-topic-partitions:6}") int partitions,
            @Value("${restaurant.kafka.order-topic-replication-factor:1}") short replicationFactor) {
        return TopicBuilder.name(name).partitions(partitions).replicas(replicationFactor).build();
    }

    @Bean
    public NewTopic orderWorkflowExecTopic(
            @Value("${restaurant.kafka.order-workflow-exec-topic}") String name,
            @Value("${restaurant.kafka.order-topic-partitions:6}") int partitions,
            @Value("${restaurant.kafka.order-topic-replication-factor:1}") short replicationFactor) {
        return TopicBuilder.name(name).partitions(partitions).replicas(replicationFactor).build();
    }
}
