package com.elingo.gamification.mapper;

import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.entity.XpEvent;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface XpEventMapper {

    @Mapping(source = "user.id", target = "userId")
    AdminXpEventResponse toAdminResponse(XpEvent xpEvent);
}
