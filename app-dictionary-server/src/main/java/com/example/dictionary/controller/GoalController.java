package com.example.dictionary.controller;

import com.example.dictionary.service.GoalService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Goals", description = "Daily goals per study module and today's progress")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @Operation(summary = "Today's progress towards each daily goal")
    @GetMapping("/today")
    public List<GoalService.GoalProgress> today(@AuthenticationPrincipal UserDetails principal) {
        return goalService.today(principal.getUsername());
    }
}
