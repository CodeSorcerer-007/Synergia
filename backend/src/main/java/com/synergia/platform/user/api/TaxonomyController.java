package com.synergia.platform.user.api;

import com.synergia.platform.challenge.domain.ChallengeCategory;
import com.synergia.platform.challenge.repository.ChallengeCategoryRepository;
import com.synergia.platform.user.domain.Skill;
import com.synergia.platform.user.repository.SkillRepository;
import java.util.List;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/taxonomy")
public class TaxonomyController {

    private final ChallengeCategoryRepository categoryRepository;
    private final SkillRepository skillRepository;

    public TaxonomyController(ChallengeCategoryRepository categoryRepository, SkillRepository skillRepository) {
        this.categoryRepository = categoryRepository;
        this.skillRepository = skillRepository;
    }

    @GetMapping("/categories")
    @Cacheable(value = "taxonomy", key = "'categories'")
    public List<ChallengeCategory> categories() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc();
    }

    @GetMapping("/skills")
    @Cacheable(value = "taxonomy", key = "'skills'")
    public List<Skill> skills() {
        return skillRepository.findAllByOrderByCategoryAscNameAsc();
    }
}
