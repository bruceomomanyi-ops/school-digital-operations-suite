package com.schoolms.dto;

import java.util.List;

public class AppCategory {

    private String id;
    private String name;
    private String description;
    private String route;
    private List<String> tasks;

    public AppCategory() {}

    public AppCategory(String id, String name, String description, String route, List<String> tasks) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.route = route;
        this.tasks = tasks;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getRoute() { return route; }
    public void setRoute(String route) { this.route = route; }

    public List<String> getTasks() { return tasks; }
    public void setTasks(List<String> tasks) { this.tasks = tasks; }
}
