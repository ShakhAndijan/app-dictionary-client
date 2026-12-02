package com.example.dictionary.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** "Please" may open or close a polite request; commas are not mistakes. */
class PleaseOrderTest {

    private static boolean accepts(String answer, String given) {
        return new LearnItem("1", "FILL", "Inglizchaga tarjima qiling: Iltimos, suvni qaynating.", null, answer, null, null, null).matches(given);
    }

    @Test
    void pleaseAtEitherEnd() {
        assertThat(accepts("Please boil the water", "Boil the water, please")).isTrue();
        assertThat(accepts("Please boil the water", "Boil the water please.")).isTrue();
        assertThat(accepts("Close the door, please", "Please close the door")).isTrue();
        assertThat(accepts("Yes, I am", "Yes I am")).isTrue();
    }

    @Test
    void otherChangesStillWrong() {
        assertThat(accepts("Please boil the water", "Boil the milk, please")).isFalse();
        assertThat(accepts("Please boil the water", "Please the water boil")).isFalse();
    }

    @Test
    void contractionsEitherWay() {
        assertThat(accepts("We aren't going", "We are not going")).isTrue();
        assertThat(accepts("They are not sleeping", "They aren't sleeping")).isTrue();
        assertThat(accepts("I am a student", "I'm a student")).isTrue();
        assertThat(accepts("It is cold", "It's cold")).isTrue();
        assertThat(accepts("I cannot swim", "I can't swim")).isTrue();
        assertThat(accepts("She won't come", "She will not come")).isTrue();
        assertThat(accepts("We aren't going", "We are going")).isFalse();
        assertThat(accepts("I would like a glass of water", "I'd like a glass of water")).isTrue();
    }

    @Test
    void simpleTimePhraseAtEitherEnd() {
        assertThat(accepts("We cook dinner together every evening", "Every evening we cook dinner together")).isTrue();
        assertThat(accepts("Where were you yesterday", "Yesterday where were you")).isFalse();
    }
}
