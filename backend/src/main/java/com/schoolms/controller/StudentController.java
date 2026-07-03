package com.schoolms.controller;

import com.schoolms.model.Student;
import com.schoolms.repository.StudentRepository;
import com.schoolms.dto.StudentCreate;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentRepository studentRepository;

    public StudentController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @GetMapping
    public List<Student> list() {
        return studentRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<Student> create(@Valid @RequestBody StudentCreate dto) {
        Student s = new Student();
        s.setFirstName(dto.getFirstName());
        s.setLastName(dto.getLastName());
        s.setEmail(dto.getEmail());
        s.setDob(dto.getDob());
        Student saved = studentRepository.save(s);
        return ResponseEntity.created(URI.create("/api/students/" + saved.getId())).body(saved);
    }
}
