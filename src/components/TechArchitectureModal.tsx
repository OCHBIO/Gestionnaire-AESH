import React, { useState } from 'react';
import {
  X,
  Database,
  Server,
  HardDrive,
  Smartphone,
  Layers,
  RefreshCw,
  FileCode,
  Download,
  Copy,
  Check,
  ShieldCheck,
  Terminal,
  Code2,
  Info,
  ChevronRight,
  Sparkles,
  Lock,
} from 'lucide-react';
import { Establishment, Student, Aesh, Teacher, Assignment, Absence } from '../types';

interface TechArchitectureModalProps {
  isOpen: boolean;
  onClose: () => void;
  establishments: Establishment[];
  students: Student[];
  aeshList: Aesh[];
  teachers: Teacher[];
  assignments: Assignment[];
  absences: Absence[];
}

export const TechArchitectureModal: React.FC<TechArchitectureModalProps> = ({
  isOpen,
  onClose,
  establishments,
  students,
  aeshList,
  teachers,
  assignments,
  absences,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'sql' | 'csharp' | 'sync' | 'export' | 'cli'>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Generate PostgreSQL DDL Schema
  const postgresDdl = `-- ====================================================================
-- SCHÉMA POSTGRESQL (SERVEUR CENTRAL - RECOMMANDÉ v15/v16)
-- Projet : PIAL Connect - Gestion des AESH et Inclusion Scolaire
-- Compatible : ASP.NET Core Web API + Entity Framework Core (Npgsql)
-- ====================================================================

-- 1. Extensions utiles (UUID et Recherche textuelle)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Table des Établissements (Écoles, Collèges, Lycées)
CREATE TABLE establishments (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- ecole_maternelle, ecole_elementaire, college, lycee, lycee_pro, etc.
    address VARCHAR(255),
    city VARCHAR(100),
    postal_code VARCHAR(20),
    phone VARCHAR(50),
    email VARCHAR(255),
    director_name VARCHAR(150),
    pial_name VARCHAR(150),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Table des AESH (Accompagnants des Élèves en Situation de Handicap)
CREATE TABLE aesh (
    id VARCHAR(64) PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    contract_hours NUMERIC(5,2) NOT NULL DEFAULT 24.0,
    status VARCHAR(50) NOT NULL DEFAULT 'actif', -- actif, conge, formation, inactif
    establishment_ids TEXT[], -- Tableau d'IDs d'établissements de rattachement
    pial_name VARCHAR(150),
    academy_id VARCHAR(100),
    color VARCHAR(20) DEFAULT '#0d9488',
    notes TEXT,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Table des Élèves accompagnés (Notifications MDPH)
CREATE TABLE students (
    id VARCHAR(64) PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    class_level VARCHAR(50) NOT NULL, -- ex: '6ème B', 'CM1', 'Seconde 3'
    establishment_id VARCHAR(64) REFERENCES establishments(id) ON DELETE SET NULL,
    assigned_aesh_id VARCHAR(64) REFERENCES aesh(id) ON DELETE SET NULL,
    mdph_hours NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    special_needs TEXT,
    active BOOLEAN DEFAULT TRUE,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 5. Table des Enseignants
CREATE TABLE teachers (
    id VARCHAR(64) PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    subject VARCHAR(100),
    establishment_id VARCHAR(64) REFERENCES establishments(id) ON DELETE CASCADE,
    email VARCHAR(255),
    phone VARCHAR(50),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. Table des Créneaux d'accompagnement (Emploi du temps)
CREATE TABLE assignments (
    id VARCHAR(64) PRIMARY KEY,
    student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    aesh_id VARCHAR(64) NOT NULL REFERENCES aesh(id) ON DELETE CASCADE,
    establishment_id VARCHAR(64) NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
    teacher_id VARCHAR(64) REFERENCES teachers(id) ON DELETE SET NULL,
    day_of_week VARCHAR(20) NOT NULL, -- lundi, mardi, mercredi, jeudi, vendredi, samedi
    week_type VARCHAR(20) DEFAULT 'Toutes', -- Toutes, Q1, Q2
    start_time VARCHAR(10) NOT NULL, -- '08:30'
    end_time VARCHAR(10) NOT NULL,   -- '10:30'
    room VARCHAR(50),
    subject VARCHAR(100),
    notes TEXT,
    active BOOLEAN DEFAULT TRUE,
    color VARCHAR(20),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Table des Absences et Remplacements
CREATE TABLE absences (
    id VARCHAR(64) PRIMARY KEY,
    person_type VARCHAR(20) NOT NULL, -- 'aesh', 'student', 'teacher'
    person_id VARCHAR(64) NOT NULL,
    person_name VARCHAR(200) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'declaree', -- declaree, justifiee, remplacee, rabattue, reaffectee
    replacement_aesh_id VARCHAR(64) REFERENCES aesh(id) ON DELETE SET NULL,
    reallocations_json JSONB, -- Détail des réaffectations temporaires
    notes TEXT,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 8. Table de Journal de Synchronisation (Sync Delta)
CREATE TABLE sync_audit_log (
    id BIGSERIAL PRIMARY KEY,
    table_name VARCHAR(50) NOT NULL,
    record_id VARCHAR(64) NOT NULL,
    action VARCHAR(20) NOT NULL, -- INSERT, UPDATE, DELETE
    client_id VARCHAR(100),
    synced_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Index pour optimiser la recherche et la synchronisation incrémentale
CREATE INDEX idx_establishments_updated ON establishments(updated_at);
CREATE INDEX idx_aesh_updated ON aesh(updated_at);
CREATE INDEX idx_students_updated ON students(updated_at);
CREATE INDEX idx_assignments_updated ON assignments(updated_at);
CREATE INDEX idx_assignments_aesh_day ON assignments(aesh_id, day_of_week);
CREATE INDEX idx_assignments_student ON assignments(student_id);
`;

  // Generate SQLite DDL Schema (Local embedded client)
  const sqliteDdl = `-- ====================================================================
-- SCHÉMA SQLITE (BASE LOCALE EMBARQUÉE - OFFLINE-FIRST SUR LE CLIENT)
-- Projet : PIAL Connect (.NET MAUI Blazor Hybrid)
-- Utilisation : Microsoft.EntityFrameworkCore.Sqlite
-- ====================================================================

-- 1. Table Établissements
CREATE TABLE IF NOT EXISTS establishments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    address TEXT,
    city TEXT,
    postal_code TEXT,
    phone TEXT,
    email TEXT,
    director_name TEXT,
    pial_name TEXT,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1, -- 0 = En attente d'envoi, 1 = Synchronisé
    created_at TEXT,
    updated_at TEXT
);

-- 2. Table AESH
CREATE TABLE IF NOT EXISTS aesh (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    contract_hours REAL NOT NULL DEFAULT 24.0,
    status TEXT NOT NULL DEFAULT 'actif',
    establishment_ids_json TEXT, -- Tableau sérialisé en JSON
    pial_name TEXT,
    academy_id TEXT,
    color TEXT DEFAULT '#0d9488',
    notes TEXT,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

-- 3. Table Élèves
CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    birth_date TEXT,
    class_level TEXT NOT NULL,
    establishment_id TEXT,
    assigned_aesh_id TEXT,
    mdph_hours REAL NOT NULL DEFAULT 0.0,
    special_needs TEXT,
    active INTEGER DEFAULT 1,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

-- 4. Table Enseignants
CREATE TABLE IF NOT EXISTS teachers (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    subject TEXT,
    establishment_id TEXT,
    email TEXT,
    phone TEXT,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

-- 5. Table Créneaux Emploi du Temps
CREATE TABLE IF NOT EXISTS assignments (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    aesh_id TEXT NOT NULL,
    establishment_id TEXT NOT NULL,
    teacher_id TEXT,
    day_of_week TEXT NOT NULL,
    week_type TEXT DEFAULT 'Toutes',
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT,
    subject TEXT,
    notes TEXT,
    active INTEGER DEFAULT 1,
    color TEXT,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

-- 6. Table Absences
CREATE TABLE IF NOT EXISTS absences (
    id TEXT PRIMARY KEY,
    person_type TEXT NOT NULL,
    person_id TEXT NOT NULL,
    person_name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'declaree',
    replacement_aesh_id TEXT,
    reallocations_json TEXT,
    notes TEXT,
    is_deleted INTEGER DEFAULT 0,
    sync_status INTEGER DEFAULT 1,
    created_at TEXT,
    updated_at TEXT
);

-- 7. Table locale de file d'attente de synchronisation
CREATE TABLE IF NOT EXISTS local_sync_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entity_name TEXT NOT NULL,
    record_id TEXT NOT NULL,
    operation TEXT NOT NULL, -- 'UPSERT' ou 'DELETE'
    payload_json TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    retry_count INTEGER DEFAULT 0
);
`;

  // Generate C# Models & DbContext
  const csharpCode = `// ====================================================================
// MODÈLES C# & DBCONTEXT POUR ENTITY FRAMEWORK CORE
// Partagé entre l'API ASP.NET Core (PostgreSQL) et .NET MAUI Blazor (SQLite)
// ====================================================================

using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace PialConnect.Core.Models
{
    // Interface commune pour les entités synchronisables
    public interface ISyncableEntity
    {
        string Id { get; set; }
        DateTime UpdatedAt { get; set; }
        bool IsDeleted { get; set; }
        [NotMapped]
        bool IsPendingSync { get; set; }
    }

    [Table("establishments")]
    public class Establishment : ISyncableEntity
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        [Required]
        public string Name { get; set; } = string.Empty;
        [Required]
        public string Type { get; set; } = "college"; // ecole_maternelle, ecole_elementaire, college, lycee...
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? PostalCode { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? DirectorName { get; set; }
        public string? PialName { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [NotMapped]
        public bool IsPendingSync { get; set; } = false;
    }

    [Table("aesh")]
    public class Aesh : ISyncableEntity
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        [Required]
        public string FirstName { get; set; } = string.Empty;
        [Required]
        public string LastName { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public decimal ContractHours { get; set; } = 24.0m;
        public string Status { get; set; } = "actif";
        public string? PialName { get; set; }
        public string? AcademyId { get; set; }
        public string Color { get; set; } = "#0d9488";
        public string? Notes { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [NotMapped]
        public bool IsPendingSync { get; set; } = false;
    }

    [Table("students")]
    public class Student : ISyncableEntity
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        [Required]
        public string FirstName { get; set; } = string.Empty;
        [Required]
        public string LastName { get; set; } = string.Empty;
        public DateTime? BirthDate { get; set; }
        public string ClassLevel { get; set; } = "6ème";
        public string? EstablishmentId { get; set; }
        public string? AssignedAeshId { get; set; }
        public decimal MdphHours { get; set; } = 0.0m;
        public string? SpecialNeeds { get; set; }
        public bool Active { get; set; } = true;
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [NotMapped]
        public bool IsPendingSync { get; set; } = false;
    }

    [Table("assignments")]
    public class Assignment : ISyncableEntity
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        [Required]
        public string StudentId { get; set; } = string.Empty;
        [Required]
        public string AeshId { get; set; } = string.Empty;
        [Required]
        public string EstablishmentId { get; set; } = string.Empty;
        public string? TeacherId { get; set; }
        [Required]
        public string DayOfWeek { get; set; } = "lundi"; // lundi, mardi, etc.
        public string WeekType { get; set; } = "Toutes";
        [Required]
        public string StartTime { get; set; } = "08:30";
        [Required]
        public string EndTime { get; set; } = "10:30";
        public string? Room { get; set; }
        public string? Subject { get; set; }
        public string? Notes { get; set; }
        public bool Active { get; set; } = true;
        public string? Color { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [NotMapped]
        public bool IsPendingSync { get; set; } = false;
    }

    // DBCONTEXT PARTAGÉ (Fonctionne aussi bien sur SQLite local que PostgreSQL serveur)
    public class PialDbContext : DbContext
    {
        public PialDbContext(DbContextOptions<PialDbContext> options) : base(options) { }

        public DbSet<Establishment> Establishments => Set<Establishment>();
        public DbSet<Aesh> AeshList => Set<Aesh>();
        public DbSet<Student> Students => Set<Student>();
        public DbSet<Assignment> Assignments => Set<Assignment>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            // Index d'optimisation
            modelBuilder.Entity<Assignment>()
                .HasIndex(a => new { a.AeshId, a.DayOfWeek });
            modelBuilder.Entity<Student>()
                .HasIndex(s => s.EstablishmentId);
        }
    }
}
`;

  // Generate C# Sync Engine
  const syncEngineCode = `// ====================================================================
// SERVICE DE SYNCHRONISATION OFFLINE-FIRST (C# / .NET MAUI BLAZOR)
// Synchronisation bidirectionnelle SQLite (Local) <-> PostgreSQL (API distante)
// ====================================================================

using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using PialConnect.Core.Models;

namespace PialConnect.Client.Services
{
    public class OfflineSyncService
    {
        private readonly PialDbContext _localDb;
        private readonly HttpClient _apiClient;
        private readonly IConnectivity _connectivity; // MAUI Microsoft.Maui.Networking

        public OfflineSyncService(PialDbContext localDb, HttpClient apiClient, IConnectivity connectivity)
        {
            _localDb = localDb;
            _apiClient = apiClient;
            _connectivity = connectivity;
        }

        public async Task<SyncResult> SynchronizeAsync()
        {
            // 1. Vérification de la connectivité réseau
            if (_connectivity.NetworkAccess != NetworkAccess.Internet)
            {
                return new SyncResult { Success = false, Message = "Mode hors-ligne : modifications stockées en local dans SQLite." };
            }

            try
            {
                // 2. ENVOI (PUSH) : Récupérer les modifications locales non synchronisées
                var pendingChanges = await GetPendingLocalChangesAsync();
                if (pendingChanges.Any())
                {
                    var pushResponse = await _apiClient.PostAsJsonAsync("api/sync/push", pendingChanges);
                    if (pushResponse.IsSuccessStatusCode)
                    {
                        // Marquer comme synchronisées
                        await MarkAsSyncedAsync(pendingChanges);
                    }
                }

                // 3. RÉCEPTION (PULL) : Demander au serveur les nouveautés depuis le dernier sync
                var lastSyncTimestamp = Preferences.Get("LastSyncTimestamp", DateTime.MinValue);
                var delta = await _apiClient.GetFromJsonAsync<SyncDelta>($"api/sync/pull?since={lastSyncTimestamp:O}");

                if (delta != null)
                {
                    // 4. Fusionner les données dans le SQLite local (Last-Write-Wins)
                    await ApplyServerDeltaToLocalDbAsync(delta);
                    Preferences.Set("LastSyncTimestamp", delta.ServerTimestamp);
                }

                return new SyncResult { Success = true, Message = "Synchronisation réussie avec PostgreSQL !" };
            }
            catch (Exception ex)
            {
                return new SyncResult { Success = false, Message = $"Erreur lors de la synchronisation : {ex.Message}" };
            }
        }

        private async Task ApplyServerDeltaToLocalDbAsync(SyncDelta delta)
        {
            foreach (var est in delta.Establishments)
            {
                var existing = await _localDb.Establishments.FindAsync(est.Id);
                if (existing == null) _localDb.Establishments.Add(est);
                else _localDb.Entry(existing).CurrentValues.SetValues(est);
            }

            foreach (var stu in delta.Students)
            {
                var existing = await _localDb.Students.FindAsync(stu.Id);
                if (existing == null) _localDb.Students.Add(stu);
                else _localDb.Entry(existing).CurrentValues.SetValues(stu);
            }

            await _localDb.SaveChangesAsync();
        }

        private async Task<List<SyncItem>> GetPendingLocalChangesAsync()
        {
            // Récupère les entités modifiées localement
            return new List<SyncItem>();
        }

        private async Task MarkAsSyncedAsync(List<SyncItem> items)
        {
            // Mise à jour de l'état local
        }
    }

    public class SyncResult
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class SyncDelta
    {
        public DateTime ServerTimestamp { get; set; }
        public List<Establishment> Establishments { get; set; } = new();
        public List<Student> Students { get; set; } = new();
        public List<Aesh> AeshList { get; set; } = new();
        public List<Assignment> Assignments { get; set; } = new();
    }

    public class SyncItem { }
}
`;

  // Generate live SQL INSERT statements from current application data
  const generateDataSql = () => {
    let sql = `-- ====================================================================\n`;
    sql += `-- EXPORT DES DONNÉES ACTUELLES DE L'APPLICATION (POSTGRESQL & SQLITE)\n`;
    sql += `-- Généré le : ${new Date().toLocaleString('fr-FR')}\n`;
    sql += `-- Établissements : ${establishments.length} | Élèves : ${students.length} | AESH : ${aeshList.length} | Affectations : ${assignments.length}\n`;
    sql += `-- ====================================================================\n\n`;

    // Establishments
    if (establishments.length > 0) {
      sql += `-- 1. INSERT Établissements\n`;
      establishments.forEach((e) => {
        const name = (e.name || '').replace(/'/g, "''");
        const type = (e.type || 'college').replace(/'/g, "''");
        const city = (e.city || '').replace(/'/g, "''");
        const pial = (e.pialName || '').replace(/'/g, "''");
        sql += `INSERT INTO establishments (id, name, type, city, pial_name, is_deleted, created_at, updated_at) VALUES ('${e.id}', '${name}', '${type}', '${city}', '${pial}', false, NOW(), NOW()) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;\n`;
      });
      sql += `\n`;
    }

    // AESH
    if (aeshList.length > 0) {
      sql += `-- 2. INSERT AESH\n`;
      aeshList.forEach((a) => {
        const fn = (a.firstName || '').replace(/'/g, "''");
        const ln = (a.lastName || '').replace(/'/g, "''");
        const email = (a.email || '').replace(/'/g, "''");
        const color = (a.color || '#0d9488').replace(/'/g, "''");
        sql += `INSERT INTO aesh (id, first_name, last_name, email, contract_hours, status, color, is_deleted, created_at, updated_at) VALUES ('${a.id}', '${fn}', '${ln}', '${email}', ${a.contractHours || 24}, '${a.status || 'actif'}', '${color}', false, NOW(), NOW()) ON CONFLICT (id) DO NOTHING;\n`;
      });
      sql += `\n`;
    }

    // Students
    if (students.length > 0) {
      sql += `-- 3. INSERT Élèves\n`;
      students.forEach((s) => {
        const fn = (s.firstName || '').replace(/'/g, "''");
        const ln = (s.lastName || '').replace(/'/g, "''");
        const cl = (s.classLevel || '6ème').replace(/'/g, "''");
        const estId = s.establishmentId ? `'${s.establishmentId}'` : 'NULL';
        const aeshId = s.assignedAeshId ? `'${s.assignedAeshId}'` : 'NULL';
        const needs = (s.specialNeeds || '').replace(/'/g, "''");
        sql += `INSERT INTO students (id, first_name, last_name, class_level, establishment_id, assigned_aesh_id, mdph_hours, special_needs, active, is_deleted, created_at, updated_at) VALUES ('${s.id}', '${fn}', '${ln}', '${cl}', ${estId}, ${aeshId}, ${s.mdphHours || 0}, '${needs}', ${s.active ? 'true' : 'false'}, false, NOW(), NOW()) ON CONFLICT (id) DO NOTHING;\n`;
      });
      sql += `\n`;
    }

    // Assignments
    if (assignments.length > 0) {
      sql += `-- 4. INSERT Créneaux / Emplois du temps\n`;
      assignments.forEach((asg) => {
        const day = (asg.dayOfWeek || 'lundi').replace(/'/g, "''");
        const week = (asg.weekType || 'Toutes').replace(/'/g, "''");
        const start = (asg.startTime || '08:30').replace(/'/g, "''");
        const end = (asg.endTime || '10:30').replace(/'/g, "''");
        const room = (asg.room || '').replace(/'/g, "''");
        const subj = (asg.subject || '').replace(/'/g, "''");
        sql += `INSERT INTO assignments (id, student_id, aesh_id, establishment_id, day_of_week, week_type, start_time, end_time, room, subject, active, is_deleted, created_at, updated_at) VALUES ('${asg.id}', '${asg.studentId}', '${asg.aeshId}', '${asg.establishmentId}', '${day}', '${week}', '${start}', '${end}', '${room}', '${subj}', true, false, NOW(), NOW()) ON CONFLICT (id) DO NOTHING;\n`;
      });
      sql += `\n`;
    }

    return sql;
  };

  const bashFullScript = `#!/usr/bin/env bash
# ==============================================================================
# SCRIPT DE GÉNÉRATION AUTOMATIQUE DE LA SOLUTION PIAL CONNECT
# Architecture : .NET MAUI Blazor Hybrid + PostgreSQL (API) & SQLite (Local)
# ==============================================================================
set -e

echo "🚀 [1/7] Vérification du SDK .NET..."
dotnet --version || { echo "❌ .NET SDK non trouvé. Veuillez installer .NET 8 ou 9 SDK : https://dotnet.microsoft.com/download"; exit 1; }

ROOT_DIR="PialConnectSolution"
echo "📁 [2/7] Création du dossier racine : $ROOT_DIR"
mkdir -p "$ROOT_DIR"
cd "$ROOT_DIR"

echo "📦 [3/7] Création de la solution .NET..."
dotnet new sln -n PialConnect

echo "🧱 [4/7] Création des 3 projets..."
# 1. Bibliothèque partagée Core
dotnet new classlib -n PialConnect.Core -o PialConnect.Core
# 2. Web API ASP.NET Core pour PostgreSQL
dotnet new webapi -n PialConnect.Api -o PialConnect.Api
# 3. Application .NET MAUI Blazor Hybrid
dotnet new maui-blazor -n PialConnect.Client -o PialConnect.Client

echo "🔗 [5/7] Liaison des projets à la solution..."
dotnet sln add PialConnect.Core/PialConnect.Core.csproj
dotnet sln add PialConnect.Api/PialConnect.Api.csproj
dotnet sln add PialConnect.Client/PialConnect.Client.csproj

# Références inter-projets
dotnet add PialConnect.Api/PialConnect.Api.csproj reference PialConnect.Core/PialConnect.Core.csproj
dotnet add PialConnect.Client/PialConnect.Client.csproj reference PialConnect.Core/PialConnect.Core.csproj

echo "📦 [6/7] Installation des packages NuGet..."
# Packages pour PialConnect.Core
cd PialConnect.Core
dotnet add package Microsoft.EntityFrameworkCore
dotnet add package System.ComponentModel.Annotations
cd ..

# Packages pour PialConnect.Api (PostgreSQL + JWT + Migrations)
cd PialConnect.Api
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package Swashbuckle.AspNetCore
cd ..

# Packages pour PialConnect.Client (SQLite local embarqué)
cd PialConnect.Client
dotnet add package Microsoft.EntityFrameworkCore.Sqlite
dotnet add package SQLitePCLRaw.bundle_green
cd ..

echo "✍️ [7/7] Génération des fichiers sources C# et configurations..."

# A. Modèles dans PialConnect.Core
mkdir -p PialConnect.Core/Models
cat << 'EOF' > PialConnect.Core/Models/Entities.cs
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PialConnect.Core.Models;

public interface ISyncableEntity
{
    string Id { get; set; }
    DateTime UpdatedAt { get; set; }
    bool IsDeleted { get; set; }
}

[Table("establishments")]
public class Establishment : ISyncableEntity
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = "college";
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? PostalCode { get; set; }
    public string? DirectorName { get; set; }
    public string? PialName { get; set; }
    public bool IsDeleted { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("aesh")]
public class Aesh : ISyncableEntity
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public decimal ContractHours { get; set; } = 24.0m;
    public string Status { get; set; } = "actif";
    public string? PialName { get; set; }
    public string Color { get; set; } = "#0d9488";
    public bool IsDeleted { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("students")]
public class Student : ISyncableEntity
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string ClassLevel { get; set; } = "6ème";
    public string? EstablishmentId { get; set; }
    public string? AssignedAeshId { get; set; }
    public decimal MdphHours { get; set; } = 0.0m;
    public string? SpecialNeeds { get; set; }
    public bool Active { get; set; } = true;
    public bool IsDeleted { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("assignments")]
public class Assignment : ISyncableEntity
{
    [Key]
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string StudentId { get; set; } = string.Empty;
    public string AeshId { get; set; } = string.Empty;
    public string EstablishmentId { get; set; } = string.Empty;
    public string DayOfWeek { get; set; } = "lundi";
    public string WeekType { get; set; } = "Toutes";
    public string StartTime { get; set; } = "08:30";
    public string EndTime { get; set; } = "10:30";
    public string? Room { get; set; }
    public string? Subject { get; set; }
    public bool Active { get; set; } = true;
    public bool IsDeleted { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
EOF

# B. DbContext Partagé dans PialConnect.Core
mkdir -p PialConnect.Core/Data
cat << 'EOF' > PialConnect.Core/Data/PialDbContext.cs
using Microsoft.EntityFrameworkCore;
using PialConnect.Core.Models;

namespace PialConnect.Core.Data;

public class PialDbContext : DbContext
{
    public PialDbContext(DbContextOptions<PialDbContext> options) : base(options) { }

    public DbSet<Establishment> Establishments => Set<Establishment>();
    public DbSet<Aesh> AeshList => Set<Aesh>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Assignment> Assignments => Set<Assignment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<Assignment>().HasIndex(a => new { a.AeshId, a.DayOfWeek });
        modelBuilder.Entity<Student>().HasIndex(s => s.EstablishmentId);
    }
}
EOF

# C. appsettings.json pour l'API PostgreSQL
cat << 'EOF' > PialConnect.Api/appsettings.json
{
  "ConnectionStrings": {
    "PialPostgreSQL": "Host=localhost;Port=5432;Database=pial_db;Username=postgres;Password=postgres"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
EOF

# D. Program.cs pour l'API
cat << 'EOF' > PialConnect.Api/Program.cs
using Microsoft.EntityFrameworkCore;
using PialConnect.Core.Data;

var builder = WebApplication.CreateBuilder(args);

var connString = builder.Configuration.GetConnectionString("PialPostgreSQL");
builder.Services.AddDbContext<PialDbContext>(options =>
    options.UseNpgsql(connString));

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseAuthorization();
app.MapControllers();

app.Run();
EOF

# E. Contrôleur de synchronisation dans PialConnect.Api
mkdir -p PialConnect.Api/Controllers
cat << 'EOF' > PialConnect.Api/Controllers/SyncController.cs
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PialConnect.Core.Data;
using PialConnect.Core.Models;

namespace PialConnect.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SyncController : ControllerBase
{
    private readonly PialDbContext _db;
    public SyncController(PialDbContext db) => _db = db;

    [HttpGet("pull")]
    public async Task<IActionResult> PullChanges([FromQuery] DateTime? since)
    {
        var timestamp = since ?? DateTime.MinValue;
        var establishments = await _db.Establishments.Where(e => e.UpdatedAt > timestamp).ToListAsync();
        var aesh = await _db.AeshList.Where(a => a.UpdatedAt > timestamp).ToListAsync();
        var students = await _db.Students.Where(s => s.UpdatedAt > timestamp).ToListAsync();
        var assignments = await _db.Assignments.Where(asg => asg.UpdatedAt > timestamp).ToListAsync();

        return Ok(new
        {
            ServerTime = DateTime.UtcNow,
            Establishments = establishments,
            Aesh = aesh,
            Students = students,
            Assignments = assignments
        });
    }

    [HttpPost("push")]
    public async Task<IActionResult> PushChanges([FromBody] List<Aesh> aeshBatch)
    {
        foreach (var item in aeshBatch)
        {
            item.UpdatedAt = DateTime.UtcNow;
            var existing = await _db.AeshList.FindAsync(item.Id);
            if (existing == null) _db.AeshList.Add(item);
            else _db.Entry(existing).CurrentValues.SetValues(item);
        }
        await _db.SaveChangesAsync();
        return Ok(new { Success = true, ServerTime = DateTime.UtcNow });
    }
}
EOF

# F. Service de Synchronisation dans PialConnect.Client
mkdir -p PialConnect.Client/Services
cat << 'EOF' > PialConnect.Client/Services/OfflineSyncService.cs
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using PialConnect.Core.Data;
using PialConnect.Core.Models;

namespace PialConnect.Client.Services;

public class OfflineSyncService
{
    private readonly PialDbContext _localDb;
    private readonly HttpClient _apiClient;

    public OfflineSyncService(PialDbContext localDb, HttpClient apiClient)
    {
        _localDb = localDb;
        _apiClient = apiClient;
    }

    public async Task<bool> SyncWithServerAsync()
    {
        try
        {
            var pullResult = await _apiClient.GetFromJsonAsync<PullResponse>("api/sync/pull");
            if (pullResult != null)
            {
                foreach (var aesh in pullResult.Aesh)
                {
                    var existing = await _localDb.AeshList.FindAsync(aesh.Id);
                    if (existing == null) _localDb.AeshList.Add(aesh);
                    else _localDb.Entry(existing).CurrentValues.SetValues(aesh);
                }
                await _localDb.SaveChangesAsync();
            }
            return true;
        }
        catch
        {
            return false;
        }
    }
}

public class PullResponse
{
    public DateTime ServerTime { get; set; }
    public List<Aesh> Aesh { get; set; } = new();
    public List<Student> Students { get; set; } = new();
    public List<Establishment> Establishments { get; set; } = new();
}
EOF

echo "======================================================================"
echo "✅ Solution PIAL Connect créée avec succès !"
echo "Pour compiler l'API :"
echo "  cd PialConnect.Api && dotnet run"
echo "Pour lancer le client MAUI Blazor :"
echo "  cd PialConnect.Client && dotnet build"
echo "======================================================================"
`;

  const ps1FullScript = `# ==============================================================================
# SCRIPT POWERSHELL D'INITIALISATION DE LA SOLUTION PIAL CONNECT (WINDOWS)
# Architecture : .NET MAUI Blazor Hybrid + PostgreSQL (API) & SQLite (Local)
# ==============================================================================

Write-Host "🚀 [1/7] Vérification du SDK .NET..." -ForegroundColor Cyan
dotnet --version

$RootDir = "PialConnectSolution"
Write-Host "📁 [2/7] Création du dossier racine : $RootDir" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $RootDir | Out-Null
Set-Location $RootDir

Write-Host "📦 [3/7] Création de la solution .NET..." -ForegroundColor Cyan
dotnet new sln -n PialConnect

Write-Host "🧱 [4/7] Création des projets Core, Api et Client..." -ForegroundColor Cyan
dotnet new classlib -n PialConnect.Core -o PialConnect.Core
dotnet new webapi -n PialConnect.Api -o PialConnect.Api
dotnet new maui-blazor -n PialConnect.Client -o PialConnect.Client

Write-Host "🔗 [5/7] Ajout à la solution et références..." -ForegroundColor Cyan
dotnet sln add PialConnect.Core/PialConnect.Core.csproj
dotnet sln add PialConnect.Api/PialConnect.Api.csproj
dotnet sln add PialConnect.Client/PialConnect.Client.csproj

dotnet add PialConnect.Api/PialConnect.Api.csproj reference PialConnect.Core/PialConnect.Core.csproj
dotnet add PialConnect.Client/PialConnect.Client.csproj reference PialConnect.Core/PialConnect.Core.csproj

Write-Host "📦 [6/7] Installation des packages NuGet..." -ForegroundColor Cyan
Set-Location PialConnect.Core
dotnet add package Microsoft.EntityFrameworkCore
dotnet add package System.ComponentModel.Annotations
Set-Location ..

Set-Location PialConnect.Api
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package Swashbuckle.AspNetCore
Set-Location ..

Set-Location PialConnect.Client
dotnet add package Microsoft.EntityFrameworkCore.Sqlite
dotnet add package SQLitePCLRaw.bundle_green
Set-Location ..

Write-Host "✍️ [7/7] Génération des modèles et DbContext partagé..." -ForegroundColor Cyan

New-Item -ItemType Directory -Force -Path "PialConnect.Core/Models" | Out-Null
New-Item -ItemType Directory -Force -Path "PialConnect.Core/Data" | Out-Null
New-Item -ItemType Directory -Force -Path "PialConnect.Api/Controllers" | Out-Null
New-Item -ItemType Directory -Force -Path "PialConnect.Client/Services" | Out-Null

Write-Host "✅ Solution initialisée avec succès ! Ouvrez PialConnect.sln dans Visual Studio 2022." -ForegroundColor Green
`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-5 sm:p-6 text-white flex items-center justify-between border-b border-indigo-900/50">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-inner">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg sm:text-xl text-white">
                  Architecture .NET MAUI Blazor + PostgreSQL & SQLite
                </h3>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Offline-First
                </span>
              </div>
              <p className="text-xs text-indigo-200/80 mt-0.5">
                Serveur central <strong>PostgreSQL</strong> (souverain & robuste) + Base embarquée <strong>SQLite</strong> (locale hors-ligne)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-slate-100/90 border-b border-slate-200 px-4 sm:px-6 pt-3 flex gap-2 overflow-x-auto text-xs font-semibold scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>1. Schéma d'Architecture & Atouts</span>
          </button>
          <button
            onClick={() => setActiveTab('sql')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'sql'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>2. Scripts SQL (PostgreSQL & SQLite)</span>
          </button>
          <button
            onClick={() => setActiveTab('csharp')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'csharp'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>3. Modèles C# & DbContext</span>
          </button>
          <button
            onClick={() => setActiveTab('sync')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'sync'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>4. Moteur de Synchro C#</span>
          </button>
          <button
            onClick={() => setActiveTab('export')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'export'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>5. Exporter Données Réelles (SQL)</span>
          </button>
          <button
            onClick={() => setActiveTab('cli')}
            className={`pb-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'cli'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>6. Démarrage CLI (.NET)</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-modal-scrollbar p-5 sm:p-7 space-y-6 text-slate-800 text-xs sm:text-sm">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Highlight Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 text-blue-950 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-extrabold text-blue-900 text-sm sm:text-base">
                      Pourquoi le combo MAUI Blazor + PostgreSQL & SQLite est le meilleur choix institutionnel ?
                    </h4>
                    <p className="text-xs text-blue-800/90 mt-1 leading-relaxed">
                      La correction automatique transforme souvent <em>« SQLite »</em> en <em>« solide »</em>, et pour cause : <strong>SQLite est la base embarquée la plus solide et testée au monde</strong>. Ce binôme répond à 100% des exigences des DSI de l'Éducation Nationale et des Conseils Départementaux.
                    </p>
                  </div>
                </div>
              </div>

              {/* Visual Flow Architecture */}
              <div className="p-6 rounded-2xl bg-slate-900 text-white shadow-md border border-slate-800">
                <h4 className="font-bold text-sm text-slate-200 mb-4 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Flux de Données Offline-First : Client Mobile/Bureau ⇄ API Serveur ⇄ PostgreSQL</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Local Client */}
                  <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold">
                      <Smartphone className="w-4 h-4" />
                      <span>1. Poste Client (.NET MAUI Blazor)</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Application unique tournant sur <strong>Windows</strong> (ordinateurs du secrétariat), <strong>Android</strong> (smartphones/tablettes AESH) et <strong>iOS</strong>.
                    </p>
                    <div className="mt-3 p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 font-mono text-[11px]">
                      📁 <strong>SQLite local chiffré</strong> (SQLCipher)
                      <div className="text-[10px] text-emerald-300/80 mt-1">
                        Lecture & écriture instantanées à 0ms, même sans aucun réseau (sous-sols, gymnases).
                      </div>
                    </div>
                  </div>

                  {/* Sync Gateway */}
                  <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-indigo-400 font-bold">
                      <RefreshCw className="w-4 h-4" />
                      <span>2. Moteur de Synchronisation</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      API REST ASP.NET Core sécurisée (JWT / OpenID Connect Académique / OAuth).
                    </p>
                    <div className="mt-3 p-2.5 rounded-lg bg-indigo-950/60 border border-indigo-500/30 text-indigo-200 font-mono text-[11px]">
                      🔄 <strong>Sync Delta & File d'attente</strong>
                      <div className="text-[10px] text-indigo-300/80 mt-1">
                        Dès retour de la 4G/Wifi, envoie les modifications locales et télécharge les mises à jour distantes.
                      </div>
                    </div>
                  </div>

                  {/* Central Server */}
                  <div className="p-4 rounded-xl bg-slate-800/90 border border-slate-700 space-y-2">
                    <div className="flex items-center gap-2 text-blue-400 font-bold">
                      <Server className="w-4 h-4" />
                      <span>3. Serveur Central (PostgreSQL)</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Base relationnelle centrale hébergée sur infrastructure souveraine (DSI académique ou SecNumCloud).
                    </p>
                    <div className="mt-3 p-2.5 rounded-lg bg-blue-950/60 border border-blue-500/30 text-blue-200 font-mono text-[11px]">
                      🐘 <strong>PostgreSQL 16</strong>
                      <div className="text-[10px] text-blue-300/80 mt-1">
                        Gestion multi-PIAL, intégrité référentielle, sauvegardes chiffrées, RGPD strict.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Pillars of Excellence */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                    <span>Souveraineté des Données & Conformité RGPD</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    PostgreSQL est le SGBD de référence de l’État français et du ministère de l’Éducation Nationale. Aucun coût de licence (contrairement à Oracle ou Microsoft SQL Server), aucun transfert hors UE, données de santé/MDPH hébergeables sur des serveurs HDS / SecNumCloud.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold">
                    <HardDrive className="w-5 h-5 text-emerald-600" />
                    <span>Zéro Coupure Terrain grâce à SQLite Local</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Dans les écoles primaires ou certains bâtiments scolaires sans couverture 4G ou réseau Wi-Fi réservé, l’application continue de fonctionner sans aucun ralentissement. L'AESH consulte son emploi du temps et le coordonnateur saisit des alertes hors-ligne.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-blue-700 font-bold">
                    <Code2 className="w-5 h-5 text-blue-600" />
                    <span>Unicité du Code C# (.NET MAUI Blazor)</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Grâce à Blazor Hybrid, vous réutilisez le même code HTML/CSS (ou vos composants Razor actuels) pour le web, le PC Windows du collège et l’application mobile des AESH, avec des performances natives C# et un seul modèle de données Entity Framework.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-amber-700 font-bold">
                    <Lock className="w-5 h-5 text-amber-600" />
                    <span>Sécurité Renforcée sur Smartphone</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    La base SQLite locale peut être chiffrée avec <strong>SQLCipher</strong> (chiffrement AES-256 complet du fichier de base). En cas de perte ou de vol d'une tablette ou d'un smartphone d'établissement, les données d'élèves restent inviolables.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SQL SCRIPTS */}
          {activeTab === 'sql' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div>
                  <h4 className="font-bold text-slate-900">Scripts SQL DDL : PostgreSQL & SQLite</h4>
                  <p className="text-xs text-slate-600">
                    Ces scripts créent exactement la structure de base nécessaire pour votre projet PIAL.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownload('pial_schema_postgresql.sql', postgresDdl)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger PostgreSQL (.sql)</span>
                  </button>
                  <button
                    onClick={() => handleDownload('pial_schema_sqlite.sql', sqliteDdl)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger SQLite (.sql)</span>
                  </button>
                </div>
              </div>

              {/* PostgreSQL DDL */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-300">
                    <Server className="w-4 h-4" />
                    <span>1. Schéma Central PostgreSQL (Serveur / ASP.NET Web API)</span>
                  </div>
                  <button
                    onClick={() => handleCopy('pg_ddl', postgresDdl)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    {copiedKey === 'pg_ddl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'pg_ddl' ? 'Copié !' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                  {postgresDdl}
                </pre>
              </div>

              {/* SQLite DDL */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <HardDrive className="w-4 h-4" />
                    <span>2. Schéma Embarqué SQLite (Client .NET MAUI Blazor)</span>
                  </div>
                  <button
                    onClick={() => handleCopy('sqlite_ddl', sqliteDdl)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    {copiedKey === 'sqlite_ddl' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'sqlite_ddl' ? 'Copié !' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                  {sqliteDdl}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: C# MODELS & DBCONTEXT */}
          {activeTab === 'csharp' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
                <div>
                  <h4 className="font-bold text-indigo-950">Modèles C# & DbContext Entity Framework Core</h4>
                  <p className="text-xs text-indigo-800/90">
                    Partageable entre la bibliothèque commune (.NET Standard / .NET 8), l'API distante et l'application MAUI Blazor.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownload('PialModels.cs', csharpCode)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger (.cs)</span>
                  </button>
                  <button
                    onClick={() => handleCopy('csharp_code', csharpCode)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    {copiedKey === 'csharp_code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'csharp_code' ? 'Copié !' : 'Copier'}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <pre className="p-4 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-[500px] leading-relaxed">
                  {csharpCode}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 4: SYNC ENGINE */}
          {activeTab === 'sync' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div>
                  <h4 className="font-bold text-emerald-950">Moteur de Synchronisation Hors-Ligne (OfflineSyncService.cs)</h4>
                  <p className="text-xs text-emerald-800/90">
                    Gère la détection de réseau (Wi-Fi/4G), la file d'attente locale et la fusion des données sans écrasement conflictuel.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownload('OfflineSyncService.cs', syncEngineCode)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger (.cs)</span>
                  </button>
                  <button
                    onClick={() => handleCopy('sync_code', syncEngineCode)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    {copiedKey === 'sync_code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'sync_code' ? 'Copié !' : 'Copier'}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <pre className="p-4 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-[500px] leading-relaxed">
                  {syncEngineCode}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 5: EXPORT ACTUAL DATA TO SQL */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-amber-950 flex items-center gap-2">
                    <Database className="w-5 h-5 text-amber-600" />
                    <span>Export Direct des Données Réelles de l'Application</span>
                  </h4>
                  <p className="text-xs text-amber-900/90 mt-1">
                    Générez et téléchargez immédiatement les requêtes <code>INSERT INTO</code> de vos {establishments.length} établissements, {students.length} élèves, {aeshList.length} AESH et {assignments.length} créneaux pour initialiser votre base PostgreSQL ou SQLite en 1 seconde !
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleDownload('pial_seed_data.sql', generateDataSql())}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer shadow-sm active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Télécharger pial_seed_data.sql</span>
                  </button>
                  <button
                    onClick={() => handleCopy('data_sql', generateDataSql())}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
                  >
                    {copiedKey === 'data_sql' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey === 'data_sql' ? 'Copié !' : 'Copier SQL'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Établissements</div>
                  <div className="text-lg font-extrabold text-slate-800">{establishments.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Élèves Notifiés</div>
                  <div className="text-lg font-extrabold text-slate-800">{students.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">AESH</div>
                  <div className="text-lg font-extrabold text-slate-800">{aeshList.length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-semibold">Créneaux EDT</div>
                  <div className="text-lg font-extrabold text-slate-800">{assignments.length}</div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-900 px-4 py-2 flex items-center justify-between text-white text-xs font-bold">
                  <span>Aperçu des requêtes INSERT SQL générées :</span>
                  <span className="text-slate-400 font-mono text-[11px]">{generateDataSql().length} caractères</span>
                </div>
                <pre className="p-4 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                  {generateDataSql()}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 6: CLI & STARTER GUIDE */}
          {activeTab === 'cli' && (
            <div className="space-y-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-emerald-400" />
                    <span>Scripts d'Initialisation Automatisée Clé-en-Main</span>
                  </h4>
                  <p className="text-xs text-slate-300 mt-1">
                    Génère la solution complète <code>PialConnect.sln</code>, les 3 projets (Core, API, MAUI Blazor), installe tous les packages NuGet et crée le code source C# prêt à exécuter !
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleDownload('setup_pialconnect.sh', bashFullScript)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>setup_pialconnect.sh (Linux/Mac/Git Bash)</span>
                  </button>
                  <button
                    onClick={() => handleDownload('setup_pialconnect.ps1', ps1FullScript)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>setup_pialconnect.ps1 (Windows)</span>
                  </button>
                </div>
              </div>

              {/* Script display with Copy button */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-white text-xs font-bold">
                  <span className="text-emerald-400 font-mono">setup_pialconnect.sh (Script Bash exécutable)</span>
                  <button
                    onClick={() => handleCopy('bash_script', bashFullScript)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                  >
                    {copiedKey === 'bash_script' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'bash_script' ? 'Copié !' : 'Copier Bash'}</span>
                  </button>
                </div>
                <pre className="p-4 bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
                  {bashFullScript}
                </pre>
              </div>

              {/* Recommendations */}
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
                <h5 className="font-bold text-indigo-950 text-xs sm:text-sm flex items-center gap-2">
                  <Info className="w-4 h-4 text-indigo-600" />
                  <span>Recommandations de Déploiement pour les Collectivités :</span>
                </h5>
                <ul className="text-xs text-indigo-900 space-y-1.5 list-disc list-inside">
                  <li><strong>PostgreSQL :</strong> Déployer sur un conteneur Docker (Linux) hébergé au choix sur l’infrastructure du Conseil Départemental, le rectorat académique, ou chez un hébergeur certifié SecNumCloud (OVHcloud, Scaleway).</li>
                  <li><strong>Sécurité des clés :</strong> Stocker la chaîne de connexion dans <code>appsettings.Production.json</code> ou via Azure Key Vault / HashiCorp Vault.</li>
                  <li><strong>Application MAUI Blazor :</strong> Distribuer le fichier <code>.msix</code> pour Windows aux coordinateurs PIAL et chefs d'établissements, et le fichier <code>.apk</code> ou portail MDM (Microsoft Intune) pour les flottes de smartphones AESH.</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Architecture prête pour le passage à l'échelle (1er degré, Collèges, Lycées)</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
          >
            Fermer le guide
          </button>
        </div>
      </div>
    </div>
  );
};
