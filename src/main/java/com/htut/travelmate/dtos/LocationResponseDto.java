package com.htut.travelmate.dtos;

import com.htut.travelmate.entities.Location;
import com.htut.travelmate.enums.LocationCategory;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Response payload representing location details.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationResponseDto {

    private Long id;
    private String title;
    private String city;
    private String country;
    private Double latitude;
    private Double longitude;
    private String description;
    private LocationCategory category;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer totalDays;
    private Instant createdAt;
    private Instant updatedAt;

    public static LocationResponseDto fromEntity(Location location) {
        return LocationResponseDto.builder()
                .id(location.getId())
                .title(location.getTitle())
                .city(location.getCity())
                .country(location.getCountry())
                .latitude(location.getLatitude())
                .longitude(location.getLongitude())
                .description(location.getDescription())
                .category(location.getCategory())
                .startDate(location.getStartDate())
                .endDate(location.getEndDate())
                .totalDays(calculateTotalDays(location.getStartDate(), location.getEndDate()))
                .createdAt(location.getCreatedAt())
                .updatedAt(location.getUpdatedAt())
                .build();
    }

    /**
     * Computes inclusive day count between start and end dates.
     */
    public static Integer calculateTotalDays(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null || endDate.isBefore(startDate)) {
            return null;
        }
        return (int) (ChronoUnit.DAYS.between(startDate, endDate) + 1);
    }
}
