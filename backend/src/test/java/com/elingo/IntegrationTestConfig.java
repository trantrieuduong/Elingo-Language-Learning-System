package com.elingo;

import com.elingo.common.service.RedisService;
import org.mockito.Mockito;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

@TestConfiguration
public class IntegrationTestConfig {

    @Bean
    @Primary
    public RedisService testRedisService() {
        return Mockito.mock(RedisService.class);
    }
}
