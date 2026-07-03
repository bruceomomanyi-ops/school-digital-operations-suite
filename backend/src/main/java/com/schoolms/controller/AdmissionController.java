package com.schoolms.controller;

import com.schoolms.model.Admission;
import com.schoolms.repository.AdmissionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/api/admissions")
public class AdmissionController {

    private final AdmissionRepository admissionRepository;

    public AdmissionController(AdmissionRepository admissionRepository) {
        this.admissionRepository = admissionRepository;
    }

    @PostMapping
    public ResponseEntity<Admission> submit(@RequestBody Admission admission) {
        Admission saved = admissionRepository.save(admission);
        return ResponseEntity.created(URI.create("/api/admissions/" + saved.getId())).body(saved);
    }
}
