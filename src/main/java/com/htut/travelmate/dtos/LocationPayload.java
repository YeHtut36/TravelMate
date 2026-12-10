package com.htut.travelmate.dtos;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.htut.travelmate.enums.LocationCategory;
import jakarta.validation.constraints.AssertTrue;

import java.time.LocalDate;

/**
 * Common contract for location create/update payloads with shared date-range validation.
 */
public interface LocationPayload {

    String getTitle();

    String getCity();

    String getCountry();

    Double getLatitude();

    Double getLongitude();

    String getDescription();

    LocationCategory getCategory();

    LocalDate getStartDate();

    LocalDate getEndDate();

    @JsonIgnore
    @AssertTrue(message = "End date cannot be earlier than start date")
    default boolean isDateRangeValid() {
        if (getStartDate() == null || getEndDate() == null) {
            return true;
        }
        return !getEndDate().isBefore(getStartDate());
    }
}
