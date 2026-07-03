package com.schoolms.config;

import com.schoolms.model.Admission;
import com.schoolms.model.Student;
import com.schoolms.repository.AdmissionRepository;
import com.schoolms.repository.StudentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class DataLoader implements CommandLineRunner {

    private final StudentRepository studentRepository;
    private final AdmissionRepository admissionRepository;
    private final com.schoolms.repository.UserRepository userRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    public DataLoader(StudentRepository studentRepository, AdmissionRepository admissionRepository, com.schoolms.repository.UserRepository userRepository, org.springframework.security.crypto.password.PasswordEncoder passwordEncoder) {
        this.studentRepository = studentRepository;
        this.admissionRepository = admissionRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }


    @Override
    public void run(String... args) throws Exception {
        if (studentRepository.count() == 0) {
            Student s1 = new Student("Alice", "Johnson", "alice.johnson@example.com", LocalDate.of(2008, 4, 12));
            Student s2 = new Student("Bob", "Smith", "bob.smith@example.com", LocalDate.of(2007, 9, 30));
            studentRepository.save(s1);
            studentRepository.save(s2);
        }

        if (admissionRepository.count() == 0) {
            Admission a1 = new Admission("Charlie Brown", "Science", "pending");
            admissionRepository.save(a1);
        }

        // create default admin user if none
        if (userRepository.count() == 0) {
            com.schoolms.model.User admin = new com.schoolms.model.User("admin", passwordEncoder.encode("password"), "ROLE_ADMIN");
            userRepository.save(admin);
        }
    }
}
