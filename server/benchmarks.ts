/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BenchmarkItem } from "../src/types";

export const BENCHMARKS: BenchmarkItem[] = [
  // 10 Real Product Prompts
  {
    id: "prod_1",
    name: "Customer Relationship Management (CRM)",
    category: "standard",
    prompt: "Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.",
    expectedEntities: ["users", "contacts", "payments", "analytics"]
  },
  {
    id: "prod_2",
    name: "Task & Project Planner",
    category: "standard",
    prompt: "A project board like Trello. Multiple workspaces, list view, drag-and-drop cards. Roles for viewers, editors, and project admins. Assignees can see task logs.",
    expectedEntities: ["workspaces", "tasks", "comments", "users"]
  },
  {
    id: "prod_3",
    name: "E-Commerce Storefront Backend",
    category: "standard",
    prompt: "An online store checkout. Products grid with categories, shopping cart, customer checkout page, orders tracking, and admin catalog management.",
    expectedEntities: ["products", "orders", "order_items", "customers"]
  },
  {
    id: "prod_4",
    name: "Patient Booking Portal",
    category: "standard",
    prompt: "Clinic appointment scheduling app. Patients search doctors by specialty, book free time slots, and write health issue tags. Doctors can accept/deny visits.",
    expectedEntities: ["doctors", "patients", "appointments", "specialties"]
  },
  {
    id: "prod_5",
    name: "SaaS Subscription Platform",
    category: "standard",
    prompt: "A content platform with premium pricing. Basic users read excerpts. Paid members get complete tutorials and comments. Admin manages content uploads.",
    expectedEntities: ["articles", "subscriptions", "comments", "users"]
  },
  {
    id: "prod_6",
    name: "Bug & Issue Tracker",
    category: "standard",
    prompt: "An issue tracker for developers. Create tickets with priority (low, medium, high), status (todo, in_progress, done), assign to developers, and log work hours.",
    expectedEntities: ["tickets", "developers", "worklogs", "projects"]
  },
  {
    id: "prod_7",
    name: "Inventory Management System",
    category: "standard",
    prompt: "Warehouse inventory app. Keep track of stock quantities, log supply arrivals, trigger low-stock alerts, and manage supplier info. Manager approval required for orders > $1000.",
    expectedEntities: ["items", "suppliers", "stock_logs", "purchase_orders"]
  },
  {
    id: "prod_8",
    name: "School Grade Book Portal",
    category: "standard",
    prompt: "Portal for teacher grading. Teachers select subjects, edit student names, input homework and exam grades, and calculate averages. Students see report cards.",
    expectedEntities: ["teachers", "students", "subjects", "grades"]
  },
  {
    id: "prod_9",
    name: "Fitness Workout Planner",
    category: "standard",
    prompt: "A logs tracker. Users record exercises, weight lifted, and sets completed. Provide custom exercises catalog, historical graphs, and premium badges.",
    expectedEntities: ["workouts", "exercises", "sets", "users"]
  },
  {
    id: "prod_10",
    name: "Event Ticket Booking System",
    category: "standard",
    prompt: "Event manager app. Register conferences, list dates and seating levels (VIP vs Standard), book tickets, and manage payments. Event staff scan ticket codes.",
    expectedEntities: ["events", "tickets", "seating", "payments"]
  },

  // 10 Edge Cases (vague, conflicting, incomplete)
  {
    id: "edge_1",
    name: "Vague Store Prompt",
    category: "vague",
    prompt: "I want an app to sell some clothes.",
    expectedEntities: ["products", "orders"]
  },
  {
    id: "edge_2",
    name: "Vague Service Booking",
    category: "vague",
    prompt: "Let people book stuff on a calendar.",
    expectedEntities: ["bookings", "slots"]
  },
  {
    id: "edge_3",
    name: "Vague Social Network",
    category: "vague",
    prompt: "A social network for dogs.",
    expectedEntities: ["dogs", "posts"]
  },
  {
    id: "edge_4",
    name: "Conflicting Access Levels",
    category: "conflicting",
    prompt: "A secure file sharing app where editors can delete files, but authors are high ranking with zero editing, and nobody can delete anyway.",
    expectedEntities: ["files", "users"]
  },
  {
    id: "edge_5",
    name: "Conflicting Payment Roles",
    category: "conflicting",
    prompt: "Premium courses app. Non-logged in users can access everything for free instantly, but premium users must pay subscription fees to open materials.",
    expectedEntities: ["courses", "lessons"]
  },
  {
    id: "edge_6",
    name: "Conflicting Schema Naming",
    category: "conflicting",
    prompt: "Invoicing software where contact invoices are called bills, but the API expects invoice documents named quotes, and customer logs use the receipt schema.",
    expectedEntities: ["bills", "receipts"]
  },
  {
    id: "edge_7",
    name: "Incomplete Blog Spec",
    category: "incomplete",
    prompt: "A publishing system for posts, but there is no register flow or comment entity mentioned.",
    expectedEntities: ["posts"]
  },
  {
    id: "edge_8",
    name: "Incomplete HR Management",
    category: "incomplete",
    prompt: "HR employee directories directory with salary fields. High-level manager approval is required, but there are no roles defined.",
    expectedEntities: ["employees", "departments"]
  },
  {
    id: "edge_9",
    name: "Incomplete Real-estate Specs",
    category: "incomplete",
    prompt: "House listings catalog with filters. Customers click apply.",
    expectedEntities: ["properties", "applications"]
  },
  {
    id: "edge_10",
    name: "Hyper-minimalist Chat Spec",
    category: "incomplete",
    prompt: "Just messages.",
    expectedEntities: ["messages"]
  },
];
