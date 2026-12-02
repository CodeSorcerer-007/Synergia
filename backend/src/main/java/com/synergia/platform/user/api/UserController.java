package com.synergia.platform.user.api;

import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.user.api.UserDtos.*;
import com.synergia.platform.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public MyProfileResponse getMe() {
        return userService.getMe(SynergiaUserPrincipal.currentRequired().userId());
    }

    @PatchMapping("/me")
    public MyProfileResponse updateMe(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateMe(SynergiaUserPrincipal.currentRequired().userId(), request);
    }

    @GetMapping("/me/profile-completion")
    public ProfileCompletionResponse profileCompletion() {
        return userService.getProfileCompletion(SynergiaUserPrincipal.currentRequired().userId());
    }

    @GetMapping("/me/export")
    public PersonalDataExportResponse exportData() {
        return userService.exportPersonalData(SynergiaUserPrincipal.currentRequired().userId());
    }

    @PostMapping("/me/deactivate")
    public ResponseEntity<Void> deactivateAccount() {
        userService.deactivateAccount(SynergiaUserPrincipal.currentRequired().userId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{username}")
    public PublicProfileResponse getPublicProfile(@PathVariable String username) {
        return userService.getPublicProfile(username, SynergiaUserPrincipal.currentOptional());
    }
}
