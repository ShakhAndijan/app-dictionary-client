package com.example.dictionary.service;

import com.example.dictionary.model.StudyGoals;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class StudyGoalsTest {

    @Test
    void missingValueMeansDefaults() {
        assertThat(StudyGoals.parse(null)).isEqualTo(StudyGoals.defaults());
        assertThat(StudyGoals.parse(null).get("course.GRAMMAR")).isEqualTo(3);
    }

    @Test
    void storedValuesWinAndUnknownOrBrokenOnesAreIgnored() {
        Map<String, Integer> goals = StudyGoals.parse("course.WRITING=0,frontend.labs=99,nope=4,course.READING=x");
        assertThat(goals.get("course.WRITING")).isZero();
        assertThat(goals.get("frontend.labs")).isEqualTo(50); // clamped to the maximum
        assertThat(goals.get("course.READING")).isEqualTo(1);
        assertThat(goals).doesNotContainKey("nope");
    }

    @Test
    void formatRoundTrips() {
        Map<String, Integer> goals = StudyGoals.defaults();
        goals.put("frontend.lessons", 4);
        assertThat(StudyGoals.parse(StudyGoals.format(goals))).isEqualTo(goals);
    }
}
