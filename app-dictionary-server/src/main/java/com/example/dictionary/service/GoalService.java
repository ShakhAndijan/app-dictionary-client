package com.example.dictionary.service;

import com.example.dictionary.model.AppUser;
import com.example.dictionary.model.DevResult;
import com.example.dictionary.model.LearnResult;
import com.example.dictionary.repository.DevLabDoneRepository;
import com.example.dictionary.repository.DevResultRepository;
import com.example.dictionary.repository.LearnResultRepository;
import com.example.dictionary.repository.ReviewLogRepository;
import com.example.dictionary.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Today's progress towards every daily goal: words, the English course skills and the Frontend course. */
@Service
public class GoalService {

    /** {@code key} is "words" or a {@link com.example.dictionary.model.StudyGoals} key; target 0 means switched off. */
    public record GoalProgress(String key, int target, int done) {
    }

    private final UserRepository userRepository;
    private final ReviewLogRepository logRepository;
    private final LearnResultRepository learnResultRepository;
    private final DevResultRepository devResultRepository;
    private final DevLabDoneRepository labDoneRepository;
    private final ZoneId zone = ZoneId.systemDefault();

    public GoalService(UserRepository userRepository, ReviewLogRepository logRepository,
                       LearnResultRepository learnResultRepository,
                       DevResultRepository devResultRepository, DevLabDoneRepository labDoneRepository) {
        this.userRepository = userRepository;
        this.logRepository = logRepository;
        this.learnResultRepository = learnResultRepository;
        this.devResultRepository = devResultRepository;
        this.labDoneRepository = labDoneRepository;
    }

    @Transactional(readOnly = true)
    public List<GoalProgress> today(String username) {
        AppUser user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Instant from = LocalDate.now(zone).atStartOfDay(zone).toInstant();

        Map<String, Integer> done = new HashMap<>();
        done.put("words", (int) logRepository.countDistinctWordsAnsweredSince(username, from));

        // English course: different lessons passed today, per skill
        learnResultRepository.findByOwnerUsernameAndCreatedAtGreaterThanEqual(username, from).stream()
                .filter(r -> LearnResult.LESSON.equals(r.getKind()) && r.isPassed())
                .collect(Collectors.toMap(LearnResult::getLessonCode, LearnResult::getSkill, (a, b) -> a))
                .values().forEach(skill -> done.merge("course." + skill, 1, Integer::sum));

        // Frontend: different lesson tests passed today, and labs solved today
        long devLessons = devResultRepository.findByOwnerUsernameAndCreatedAtGreaterThanEqual(username, from).stream()
                .filter(r -> DevResult.LESSON.equals(r.getKind()) && r.isPassed())
                .map(DevResult::getLessonCode).distinct().count();
        done.put("frontend.lessons", (int) devLessons);
        done.put("frontend.labs", (int) labDoneRepository.countByOwnerUsernameAndCreatedAtGreaterThanEqual(username, from));

        List<GoalProgress> list = new ArrayList<>();
        list.add(new GoalProgress("words", user.getDailyGoal(), done.get("words")));
        user.getStudyGoals().forEach((key, target) -> list.add(new GoalProgress(key, target, done.getOrDefault(key, 0))));
        return list;
    }
}
