package com.example.dictionary.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.io.InputStream;

import static org.assertj.core.api.Assertions.assertThat;

class PossessiveContentTest {

    /** Without the owner in brackets, "These keys are ___." could be mine, yours, his... */
    @Test
    void everyPossessiveGapNamesTheOwner() throws Exception {
        int found = 0;
        try (InputStream in = getClass().getResourceAsStream("/learn/a1-grammar.json")) {
            for (JsonNode lesson : new ObjectMapper().readTree(in)) {
                if (!"a1-gram-44-fill".equals(lesson.get("code").asText())) continue;
                for (JsonNode item : lesson.get("items")) {
                    assertThat(item.get("prompt").asText()).matches(".* [(](I|you|he|she|it|we|they)[)]");
                    found++;
                }
            }
        }
        assertThat(found).isEqualTo(30);
    }
}
