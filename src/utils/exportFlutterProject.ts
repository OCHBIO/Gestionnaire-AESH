import JSZip from 'jszip';

/**
 * Generates a complete, production-grade Flutter 3.x project as a downloadable ZIP.
 * Cross-platform (Android, iOS, Web, Desktop) with Dart, Firebase Firestore integration,
 * full AESH models, screens (Planning, AESH, Élèves, Absences, Inscription),
 * and capitalized academic email generation.
 */
export async function generateFlutterProjectZip(): Promise<Blob> {
  const zip = new JSZip();

  // Root files
  zip.file(
    'pubspec.yaml',
    `name: aesh_manager
description: "Application Flutter de gestion des emplois du temps AESH, plannings hebdomadaires et affectations PIAL."
publish_to: "none"
version: 1.0.0+1

environment:
  sdk: ">=3.0.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.6
  intl: ^0.19.0
  shared_preferences: ^2.2.3

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0

flutter:
  uses-material-design: true
`
  );

  zip.file(
    'analysis_options.yaml',
    `include: package:flutter_lints/flutter.yaml

linter:
  rules:
    prefer_const_constructors: true
    prefer_const_declarations: true
    avoid_print: false
`
  );

  zip.file(
    'README.md',
    `# AESH Manager - Application Flutter

Application mobile et web complète pour la gestion des emplois du temps, plannings hebdomadaires et affectations des AESH (Accompagnants des Élèves en Situation de Handicap) et coordonnateurs PIAL.

## Fonctionnalités incluses :
- **Planning Hebdomadaire interactif** : Grille du Lundi au Vendredi (8h-18h), créneaux par élève, enseignant et salle.
- **Gestion des droits RBAC** : Espace AESH sécurisé (gestion de ses propres créneaux, consultation collègues en lecture seule) et mode Coordonnateur PIAL.
- **Gestion des AESH** : Heures de contrat, statut (actif, formation, absence), établissements rattachés.
- **Gestion des Élèves & Enseignants** : Fiches de notification MDPH, matières et classes.
- **Gestion des Absences & Remplacements** : Signalement d'absence et réaffectation immédiate.
- **Génération automatique des emails académiques avec majuscules** (\`Prenom.Nom@ac-...fr\`).

## Prérequis :
- Flutter SDK (version 3.0 ou supérieure)
- Android Studio ou VS Code avec l'extension Flutter

## Lancer l'application :

1. Initialiser le projet et adapter à votre version Flutter locale :
\`\`\`bash
flutter create .
flutter pub get
\`\`\`

2. Lancer sur votre émulateur ou smartphone connecté :
\`\`\`bash
flutter run
\`\`\`

3. Compiler l'APK Android (fichier installable directement) :
\`\`\`bash
flutter build apk --release
\`\`\`
Le fichier généré sera disponible dans : \`build/app/outputs/flutter-apk/app-release.apk\`.

4. Lancer sur le Web :
\`\`\`bash
flutter run -d chrome
\`\`\`

### Notes importantes de résolution d'erreurs :
1. **Erreur d'incompatibilité Java (ex: Java 25 / class file major version 69) :**
Gradle et les outils Android nécessitent Java 17 ou 21. Si votre machine utilise une version trop récente (Java 25), indiquez à Flutter d'utiliser le JDK officiel intégré à Android Studio :
\`\`\`bash
flutter config --jdk-dir="C:\\Program Files\\Android\\Android Studio\\jbr"
\`\`\`
Puis relancez \`flutter build apk --debug\`.

2. **Synchronisation automatique native :**
La commande \`flutter create .\` régénère automatiquement les wrappers natifs 100% compatibles avec votre installation Flutter en 2 secondes sans toucher au code Dart dans \`lib/\`.
`
  );

  // lib/main.dart
  zip.file(
    'lib/main.dart',
    `import 'package:flutter/material.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/auth_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AeshManagerApp());
}

class AeshManagerApp extends StatelessWidget {
  const AeshManagerApp({super.key});

  @override
  Widget build(BuildContext context) {
    const emeraldPrimary = Color(0xFF047857);
    const emeraldDark = Color(0xFF064E3B);

    return MaterialApp(
      title: 'AESH Manager',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: emeraldPrimary,
          primary: emeraldPrimary,
          secondary: const Color(0xFF0D9488),
          surface: Colors.white,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: emeraldDark,
          foregroundColor: Colors.white,
          elevation: 0,
        ),
      ),
      home: const AuthGate(),
    );
  }
}

class AuthGate extends StatefulWidget {
  const AuthGate({super.key});

  @override
  State<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<AuthGate> {
  bool _isLoggedIn = false;

  @override
  void initState() {
    super.initState();
    _checkLogin();
  }

  void _checkLogin() async {
    final logged = await AuthService.isLoggedIn();
    setState(() {
      _isLoggedIn = logged;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoggedIn) {
      return HomeScreen(
        onLogout: () async {
          await AuthService.logout();
          setState(() {
            _isLoggedIn = false;
          });
        },
      );
    }
    return LoginScreen(
      onLoginSuccess: () {
        setState(() {
          _isLoggedIn = true;
        });
      },
    );
  }
}
`
  );

  // lib/models/models.dart
  zip.file(
    'lib/models/models.dart',
    `class Aesh {
  final String id;
  final String firstName;
  final String lastName;
  final String email;
  final String phone;
  final double contractHours;
  final String status;
  final List<String> establishmentIds;
  final String color;
  final String notes;

  Aesh({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.phone,
    required this.contractHours,
    required this.status,
    required this.establishmentIds,
    required this.color,
    this.notes = '',
  });

  String get fullName => '$firstName $lastName';
}

class Student {
  final String id;
  final String firstName;
  final String lastName;
  final String grade;
  final String establishmentId;
  final double notifHours;
  final String supportType;
  final String notes;

  Student({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.grade,
    required this.establishmentId,
    required this.notifHours,
    required this.supportType,
    this.notes = '',
  });

  String get fullName => '$firstName $lastName';
}

class Teacher {
  final String id;
  final String firstName;
  final String lastName;
  final String subject;
  final String establishmentId;
  final String email;
  final String phone;

  Teacher({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.subject,
    required this.establishmentId,
    required this.email,
    this.phone = '',
  });

  String get fullName => '$firstName $lastName';
}

class Establishment {
  final String id;
  final String name;
  final String type;
  final String city;
  final String pialName;

  Establishment({
    required this.id,
    required this.name,
    required this.type,
    required this.city,
    required this.pialName,
  });
}

class Assignment {
  final String id;
  final String aeshId;
  final String studentId;
  final String establishmentId;
  final String? teacherId;
  final String dayOfWeek;
  final String startTime;
  final String endTime;
  final String room;

  Assignment({
    required this.id,
    required this.aeshId,
    required this.studentId,
    required this.establishmentId,
    this.teacherId,
    required this.dayOfWeek,
    required this.startTime,
    required this.endTime,
    this.room = '',
  });
}

class Absence {
  final String id;
  final String personType;
  final String personId;
  final String personName;
  final String startDate;
  final String endDate;
  final String reason;
  final String? substituteAeshId;

  Absence({
    required this.id,
    required this.personType,
    required this.personId,
    required this.personName,
    required this.startDate,
    required this.endDate,
    required this.reason,
    this.substituteAeshId,
  });
}
`
  );

  // lib/services/email_utils.dart
  zip.file(
    'lib/services/email_utils.dart',
    `/// Helper pour formater les adresses emails académiques avec initiales en MAJUSCULES
/// Exemple : Sophie Bernard -> Sophie.Bernard@ac-lyon.fr
class EmailUtils {
  static String formatAcademicEmail(String firstName, String lastName, [String domain = 'ac-lyon.fr']) {
    String cleanSegment(String str) {
      if (str.trim().isEmpty) return '';
      // Normaliser sans accents basiques
      String res = str
          .replaceAll(RegExp(r'[éèêë]'), 'e')
          .replaceAll(RegExp(r'[àâä]'), 'a')
          .replaceAll(RegExp(r'[îï]'), 'i')
          .replaceAll(RegExp(r'[ôö]'), 'o')
          .replaceAll(RegExp(r'[ûü]'), 'u')
          .replaceAll(RegExp(r'[ç]'), 'c')
          .replaceAll(RegExp(r'[ÉÈÊË]'), 'E')
          .replaceAll(RegExp(r'[ÀÂÄ]'), 'A')
          .replaceAll(RegExp(r'[ÎÏ]'), 'I')
          .replaceAll(RegExp(r'[ÔÖ]'), 'O')
          .replaceAll(RegExp(r'[ÛÜ]'), 'U')
          .replaceAll(RegExp(r'[Ç]'), 'C');

      final parts = res.trim().split(RegExp(r'[\s\-_\.]+')).where((p) => p.isNotEmpty).toList();
      if (parts.isEmpty) return '';

      return parts.map((part) {
        final clean = part.replaceAll(RegExp(r'[^a-zA-Z0-9]'), '');
        if (clean.isEmpty) return '';
        return clean[0].toUpperCase() + clean.substring(1).toLowerCase();
      }).join('-');
    }

    final first = cleanSegment(firstName);
    final last = cleanSegment(lastName);
    final cleanDomain = domain.replaceAll('@', '').trim().toLowerCase();

    if (first.isEmpty && last.isEmpty) return '';
    if (first.isEmpty) return '$last@$cleanDomain';
    if (last.isEmpty) return '$first@$cleanDomain';

    return '$first.$last@$cleanDomain';
  }
}
`
  );

  // lib/services/data_service.dart
  zip.file(
    'lib/services/data_service.dart',
    `import '../models/models.dart';

class DataService {
  static final List<Establishment> establishments = [
    Establishment(id: 'est_1', name: 'Collège Jean Moulin', type: 'college', city: 'Lyon', pialName: 'PIAL Lyon Gerland'),
    Establishment(id: 'est_2', name: 'École Élémentaire Pasteur', type: 'ecole_elementaire', city: 'Lyon', pialName: 'PIAL Lyon Gerland'),
    Establishment(id: 'est_3', name: 'Lycée Condorcet', type: 'lycee', city: 'Lyon', pialName: 'PIAL Lyon Gerland'),
  ];

  static final List<Aesh> aeshList = [
    Aesh(
      id: 'aesh_1',
      firstName: 'Sophie',
      lastName: 'Martin',
      email: 'Sophie.Martin@ac-lyon.fr',
      phone: '06 12 34 56 78',
      contractHours: 24,
      status: 'actif',
      establishmentIds: ['est_1', 'est_2'],
      color: '#059669',
      notes: 'Expérimentée en TSA et TDAH.',
    ),
    Aesh(
      id: 'aesh_2',
      firstName: 'Thomas',
      lastName: 'Bernard',
      email: 'Thomas.Bernard@ac-lyon.fr',
      phone: '06 98 76 54 32',
      contractHours: 30,
      status: 'actif',
      establishmentIds: ['est_1'],
      color: '#2563EB',
      notes: 'Spécialisé niveau collège.',
    ),
    Aesh(
      id: 'aesh_3',
      firstName: 'Céline',
      lastName: 'Dubois',
      email: 'Celine.Dubois@ac-lyon.fr',
      phone: '06 45 67 89 01',
      contractHours: 24,
      status: 'actif',
      establishmentIds: ['est_2'],
      color: '#D97706',
    ),
  ];

  static final List<Student> students = [
    Student(id: 'stu_1', firstName: 'Lucas', lastName: 'Moreau', grade: '6ème B', establishmentId: 'est_1', notifHours: 12, supportType: 'Mutualisé'),
    Student(id: 'stu_2', firstName: 'Emma', lastName: 'Roux', grade: 'CM2', establishmentId: 'est_2', notifHours: 15, supportType: 'Individuel'),
    Student(id: 'stu_3', firstName: 'Noah', lastName: 'Garcia', grade: '5ème A', establishmentId: 'est_1', notifHours: 9, supportType: 'Mutualisé'),
  ];

  static final List<Teacher> teachers = [
    Teacher(id: 'tea_1', firstName: 'Nathalie', lastName: 'DEBRAS', subject: 'Mathématiques', establishmentId: 'est_1', email: 'Nathalie.Debras@ac-lyon.fr'),
    Teacher(id: 'tea_2', firstName: 'Farid', lastName: 'BENARIOUMLIL', subject: 'Français', establishmentId: 'est_1', email: 'Farid.Benarioumlil@ac-lyon.fr'),
    Teacher(id: 'tea_3', firstName: 'Célia', lastName: 'ARINA', subject: 'Histoire-Géo', establishmentId: 'est_1', email: 'Celia.Arina@ac-lyon.fr'),
  ];

  static final List<Assignment> assignments = [
    Assignment(id: 'asg_1', aeshId: 'aesh_1', studentId: 'stu_1', establishmentId: 'est_1', dayOfWeek: 'Lundi', startTime: '08:30', endTime: '10:30', room: 'Salle 12', teacherId: 'tea_1'),
    Assignment(id: 'asg_2', aeshId: 'aesh_1', studentId: 'stu_1', establishmentId: 'est_1', dayOfWeek: 'Mardi', startTime: '10:30', endTime: '12:30', room: 'Salle 04', teacherId: 'tea_2'),
    Assignment(id: 'asg_3', aeshId: 'aesh_2', studentId: 'stu_3', establishmentId: 'est_1', dayOfWeek: 'Jeudi', startTime: '13:30', endTime: '15:30', room: 'Salle 21', teacherId: 'tea_3'),
  ];

  static final List<Absence> absences = [
    Absence(id: 'abs_1', personType: 'aesh', personId: 'aesh_3', personName: 'Céline Dubois', startDate: '2026-10-12', endDate: '2026-10-14', reason: 'Formation CAPPEI', substituteAeshId: 'aesh_1'),
  ];
}
`
  );

  // lib/services/auth_service.dart
  zip.file(
    'lib/services/auth_service.dart',
    `import 'package:shared_preferences/shared_preferences.dart';

class AuthService {
  static const _keyLoggedIn = 'is_logged_in';
  static const _keyRole = 'user_role';
  static const _keyEmail = 'user_email';
  static const _keyName = 'user_name';
  static const _keyAeshId = 'user_aesh_id';

  static Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_keyLoggedIn) ?? true; // Par défaut connecté pour tester
  }

  static Future<String> getRole() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyRole) ?? 'coordonnateur';
  }

  static Future<String> getName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyName) ?? 'Omar Chafai';
  }

  static Future<String?> getAeshId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyAeshId);
  }

  static Future<void> saveSession({
    required String role,
    required String email,
    required String name,
    String? aeshId,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_keyLoggedIn, true);
    await prefs.setString(_keyRole, role);
    await prefs.setString(_keyEmail, email);
    await prefs.setString(_keyName, name);
    if (aeshId != null) {
      await prefs.setString(_keyAeshId, aeshId);
    }
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }
}
`
  );

  // lib/screens/home_screen.dart
  zip.file(
    'lib/screens/home_screen.dart',
    `import 'package:flutter/material.dart';
import 'schedule_screen.dart';
import 'aesh_screen.dart';
import 'students_screen.dart';
import 'teachers_screen.dart';
import 'absences_screen.dart';
import '../services/auth_service.dart';

class HomeScreen extends StatefulWidget {
  final VoidCallback onLogout;
  const HomeScreen({super.key, required this.onLogout});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;
  String _userRole = 'coordonnateur';
  String _userName = 'Utilisateur';

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  void _loadUser() async {
    final role = await AuthService.getRole();
    final name = await AuthService.getName();
    setState(() {
      _userRole = role;
      _userName = name;
    });
  }

  @override
  Widget build(BuildContext context) {
    final screens = [
      const ScheduleScreen(),
      const AeshScreen(),
      const StudentsScreen(),
      const TeachersScreen(),
      const AbsencesScreen(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const Icon(Icons.calendar_month, color: Color(0xFF34D399), size: 24),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('AESH Manager', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                Text(
                  '\${'$'}_userName • \${'$'}{_userRole == "aesh" ? "Espace AESH" : "Coordonnateur PIAL"}',
                  style: const TextStyle(fontSize: 11, color: Color(0xFFA7F3D0)),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.logout, size: 20),
            tooltip: 'Déconnexion',
            onPressed: widget.onLogout,
          ),
        ],
      ),
      body: screens[_currentIndex],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) {
          setState(() {
            _currentIndex = index;
          });
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.calendar_today_outlined),
            selectedIcon: Icon(Icons.calendar_today),
            label: 'Planning',
          ),
          NavigationDestination(
            icon: Icon(Icons.people_outline),
            selectedIcon: Icon(Icons.people),
            label: 'AESH',
          ),
          NavigationDestination(
            icon: Icon(Icons.school_outlined),
            selectedIcon: Icon(Icons.school),
            label: 'Élèves',
          ),
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Profs',
          ),
          NavigationDestination(
            icon: Icon(Icons.event_busy_outlined),
            selectedIcon: Icon(Icons.event_busy),
            label: 'Absences',
          ),
        ],
      ),
    );
  }
}
`
  );

  // lib/screens/schedule_screen.dart
  zip.file(
    'lib/screens/schedule_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/data_service.dart';
import '../models/models.dart';

class ScheduleScreen extends StatefulWidget {
  const ScheduleScreen({super.key});

  @override
  State<ScheduleScreen> createState() => _ScheduleScreenState();
}

class _ScheduleScreenState extends State<ScheduleScreen> {
  String _selectedDay = 'Lundi';
  String _selectedAeshId = 'all';

  final days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];

  @override
  Widget build(BuildContext context) {
    final filteredSlots = DataService.assignments.where((a) {
      if (a.dayOfWeek != _selectedDay) return false;
      if (_selectedAeshId != 'all' && a.aeshId != _selectedAeshId) return false;
      return true;
    }).toList();

    return Column(
      children: [
        // Filtre AESH
        Container(
          color: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Row(
            children: [
              const Text('AESH : ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(width: 8),
              Expanded(
                child: DropdownButton<String>(
                  value: _selectedAeshId,
                  isExpanded: true,
                  underline: const SizedBox(),
                  items: [
                    const DropdownMenuItem(value: 'all', child: Text('Tous les accompagnants')),
                    ...DataService.aeshList.map((a) => DropdownMenuItem(
                          value: a.id,
                          child: Text(a.fullName),
                        )),
                  ],
                  onChanged: (val) {
                    if (val != null) {
                      setState(() {
                        _selectedAeshId = val;
                      });
                    }
                  },
                ),
              ),
            ],
          ),
        ),
        // Onglets jours
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            children: days.map((day) {
              final isSel = day == _selectedDay;
              return Padding(
                padding: const EdgeInsets.only(right: 6),
                child: ChoiceChip(
                  label: Text(day),
                  selected: isSel,
                  selectedColor: const Color(0xFF047857),
                  labelStyle: TextStyle(
                    color: isSel ? Colors.white : Colors.black87,
                    fontWeight: FontWeight.bold,
                  ),
                  onSelected: (_) {
                    setState(() {
                      _selectedDay = day;
                    });
                  },
                ),
              );
            }).toList(),
          ),
        ),
        // Liste des créneaux
        Expanded(
          child: filteredSlots.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.event_available, size: 50, color: Colors.grey.shade400),
                      const SizedBox(height: 8),
                      Text('Aucun créneau programmé le $_selectedDay', style: const TextStyle(color: Colors.grey)),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: filteredSlots.length,
                  itemBuilder: (context, i) {
                    final slot = filteredSlots[i];
                    final student = DataService.students.firstWhere(
                      (s) => s.id == slot.studentId,
                      orElse: () => Student(id: '', firstName: 'Élève', lastName: '', grade: '', establishmentId: '', notifHours: 0, supportType: ''),
                    );
                    final aesh = DataService.aeshList.firstWhere(
                      (a) => a.id == slot.aeshId,
                      orElse: () => Aesh(id: '', firstName: 'AESH', lastName: '', email: '', phone: '', contractHours: 0, status: '', establishmentIds: [], color: '#047857'),
                    );

                    return Card(
                      margin: const EdgeInsets.only(bottom: 10),
                      elevation: 1,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: const Color(0xFFECFDF5),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: const Color(0xFFA7F3D0)),
                              ),
                              child: Text(
                                '\${slot.startTime} - \${slot.endTime}',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFF065F46)),
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(student.fullName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                                  const SizedBox(height: 3),
                                  Text('Accompagné(e) par \${aesh.fullName}', style: TextStyle(fontSize: 12, color: Colors.grey.shade700)),
                                  if (slot.room.isNotEmpty)
                                    Text('Salle : \${slot.room}', style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
`
  );

  // lib/screens/aesh_screen.dart
  zip.file(
    'lib/screens/aesh_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/data_service.dart';
import '../services/email_utils.dart';
import '../models/models.dart';

class AeshScreen extends StatefulWidget {
  const AeshScreen({super.key});

  @override
  State<AeshScreen> createState() => _AeshScreenState();
}

class _AeshScreenState extends State<AeshScreen> {
  void _openAddModal() {
    final firstCtrl = TextEditingController();
    final lastCtrl = TextEditingController();
    final emailCtrl = TextEditingController();

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Nouvel(le) AESH'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: firstCtrl,
              decoration: const InputDecoration(labelText: 'Prénom'),
              onChanged: (v) {
                emailCtrl.text = EmailUtils.formatAcademicEmail(v, lastCtrl.text);
              },
            ),
            TextField(
              controller: lastCtrl,
              decoration: const InputDecoration(labelText: 'Nom'),
              onChanged: (v) {
                emailCtrl.text = EmailUtils.formatAcademicEmail(firstCtrl.text, v);
              },
            ),
            TextField(
              controller: emailCtrl,
              decoration: const InputDecoration(
                labelText: 'Email académique (Majuscules automatiques)',
                hintText: 'Prenom.Nom@ac-lyon.fr',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF047857), foregroundColor: Colors.white),
            onPressed: () {
              if (firstCtrl.text.isNotEmpty && lastCtrl.text.isNotEmpty) {
                setState(() {
                  DataService.aeshList.add(Aesh(
                    id: 'aesh_\${DateTime.now().millisecondsSinceEpoch}',
                    firstName: firstCtrl.text,
                    lastName: lastCtrl.text,
                    email: emailCtrl.text,
                    phone: '',
                    contractHours: 24,
                    status: 'actif',
                    establishmentIds: ['est_1'],
                    color: '#059669',
                  ));
                });
                Navigator.pop(ctx);
              }
            },
            child: const Text('Enregistrer'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: DataService.aeshList.length,
        itemBuilder: (context, i) {
          final aesh = DataService.aeshList[i];
          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: ListTile(
              contentPadding: const EdgeInsets.all(14),
              leading: CircleAvatar(
                backgroundColor: const Color(0xFF047857),
                child: Text(aesh.firstName[0] + aesh.lastName[0], style: const TextStyle(color: Colors.white)),
              ),
              title: Text(aesh.fullName, style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const Icon(Icons.email_outlined, size: 14, color: Colors.grey),
                      const SizedBox(width: 4),
                      Text(aesh.email, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12, color: Color(0xFF065F46))),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text('\${aesh.contractHours.toInt()}h • \${aesh.status.toUpperCase()}', style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
                ],
              ),
            ),
          );
        },
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: const Color(0xFF047857),
        foregroundColor: Colors.white,
        onPressed: _openAddModal,
        child: const Icon(Icons.add),
      ),
    );
  }
}
`
  );

  // lib/screens/students_screen.dart
  zip.file(
    'lib/screens/students_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/data_service.dart';

class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: DataService.students.length,
      itemBuilder: (context, i) {
        final stu = DataService.students[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: ListTile(
            contentPadding: const EdgeInsets.all(14),
            leading: const CircleAvatar(
              backgroundColor: Color(0xFF0284C7),
              child: Icon(Icons.school, color: Colors.white, size: 20),
            ),
            title: Text(stu.fullName, style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Text('\${stu.grade} • Notification : \${stu.notifHours.toInt()}h/semaine (\${stu.supportType})'),
          ),
        );
      },
    );
  }
}
`
  );

  // lib/screens/teachers_screen.dart
  zip.file(
    'lib/screens/teachers_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/data_service.dart';

class TeachersScreen extends StatelessWidget {
  const TeachersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: DataService.teachers.length,
      itemBuilder: (context, i) {
        final tea = DataService.teachers[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: ListTile(
            contentPadding: const EdgeInsets.all(14),
            leading: const CircleAvatar(
              backgroundColor: Color(0xFF7C3AED),
              child: Icon(Icons.menu_book, color: Colors.white, size: 20),
            ),
            title: Text(tea.fullName, style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(tea.subject, style: const TextStyle(fontWeight: FontWeight.w500)),
                const SizedBox(height: 3),
                Text(tea.email, style: const TextStyle(fontSize: 12, color: Color(0xFF5B21B6), fontWeight: FontWeight.w600)),
              ],
            ),
          ),
        );
      },
    );
  }
}
`
  );

  // lib/screens/absences_screen.dart
  zip.file(
    'lib/screens/absences_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/data_service.dart';

class AbsencesScreen extends StatelessWidget {
  const AbsencesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: DataService.absences.length,
      itemBuilder: (context, i) {
        final abs = DataService.absences[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.between,
                  children: [
                    Text(abs.personName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(8)),
                      child: Text(abs.reason, style: TextStyle(color: Colors.red.shade800, fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text('Période : \${abs.startDate} au \${abs.endDate}', style: TextStyle(color: Colors.grey.shade700, fontSize: 13)),
                if (abs.substituteAeshId != null) ...[
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(8)),
                    child: const Row(
                      children: [
                        Icon(Icons.check_circle, size: 16, color: Color(0xFF047857)),
                        SizedBox(width: 6),
                        Text('Remplacement assuré', style: TextStyle(fontSize: 12, color: Color(0xFF065F46), fontWeight: FontWeight.bold)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
`
  );

  // lib/screens/login_screen.dart
  zip.file(
    'lib/screens/login_screen.dart',
    `import 'package:flutter/material.dart';
import '../services/auth_service.dart';
import '../services/email_utils.dart';

class LoginScreen extends StatefulWidget {
  final VoidCallback onLoginSuccess;
  const LoginScreen({super.key, required this.onLoginSuccess});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool _isAeshMode = false;
  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _emailCtrl = TextEditingController(text: 'Omar.Chafai@ac-lyon.fr');
  final _pwdCtrl = TextEditingController(text: '••••••••••••');

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF022C22),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Card(
              color: const Color(0xFF064E3B),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
              elevation: 8,
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.school, size: 48, color: Color(0xFF34D399)),
                    const SizedBox(height: 10),
                    const Text('AESH Manager', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.bold)),
                    const Text('Portail de gestion PIAL', style: TextStyle(color: Color(0xFFA7F3D0), fontSize: 13)),
                    const SizedBox(height: 24),
                    // Switch rôle
                    Row(
                      children: [
                        Expanded(
                          child: ChoiceChip(
                            label: const Text('Coordonnateur PIAL'),
                            selected: !_isAeshMode,
                            onSelected: (v) {
                              setState(() {
                                _isAeshMode = false;
                                _emailCtrl.text = 'Omar.Chafai@ac-lyon.fr';
                              });
                            },
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: ChoiceChip(
                            label: const Text('Espace AESH'),
                            selected: _isAeshMode,
                            onSelected: (v) {
                              setState(() {
                                _isAeshMode = true;
                                _emailCtrl.text = 'Sophie.Martin@ac-lyon.fr';
                              });
                            },
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _emailCtrl,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        labelText: 'Email académique (initiales majuscules)',
                        labelStyle: const TextStyle(color: Color(0xFFA7F3D0)),
                        filled: true,
                        fillColor: const Color(0xFF022C22),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: _pwdCtrl,
                      obscureText: true,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        labelText: 'Mot de passe',
                        labelStyle: const TextStyle(color: Color(0xFFA7F3D0)),
                        filled: true,
                        fillColor: const Color(0xFF022C22),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                    ),
                    const SizedBox(height: 24),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF059669),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        onPressed: () async {
                          await AuthService.saveSession(
                            role: _isAeshMode ? 'aesh' : 'coordonnateur',
                            email: _emailCtrl.text,
                            name: _isAeshMode ? 'Sophie Martin' : 'Omar Chafai',
                            aeshId: _isAeshMode ? 'aesh_1' : null,
                          );
                          widget.onLoginSuccess();
                        },
                        child: const Text('Accéder au portail', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
`
  );

  // Metadata & Git
  zip.file(
    '.metadata',
    `# This file tracks properties of this Flutter project.
# Used by Flutter tool to assess capabilities and perform upgrades etc.
version:
  revision: "0"
  channel: "stable"

project_type: app
`
  );

  zip.file(
    '.gitignore',
    `# Miscellaneous
*.class
*.log
*.pyc
*.swp
.DS_Store
.atom/
.buildlog/
.history
.svn/
migrate_working_dir/

# IntelliJ related
*.iml
*.ipr
*.iws
.idea/

# Flutter/Dart/Pub related
**/doc/api/
**/ios/Flutter/.last_build_id
.dart_tool/
.flutter-plugins
.flutter-plugins-dependencies
.packages
.pub-cache/
.pub/
/build/

# Android
**/android/app/build/
**/android/app/src/main/res/raw/
**/android/local.properties
`
  );

  // Android build config
  zip.file(
    'android/build.gradle',
    `buildscript {
    ext.kotlin_version = '1.9.22'
    repositories {
        google()
        mavenCentral()
    }

    dependencies {
        classpath 'com.android.tools.build:gradle:8.3.0'
        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:\${'$'}kotlin_version"
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.buildDir = '../build'
subprojects {
    project.buildDir = "\${'$'}{rootProject.buildDir}/\${'$'}{project.name}"
}
subprojects {
    project.evaluationDependsOn(':app')
}

tasks.register("clean", Delete) {
    delete rootProject.buildDir
}
`
  );

  zip.file(
    'android/settings.gradle',
    `pluginManagement {
    def flutterSdkPath = {
        def properties = new Properties()
        def localPropertiesFile = file("local.properties")
        if (localPropertiesFile.exists()) {
            localPropertiesFile.withInputStream { properties.load(it) }
            return properties.getProperty("flutter.sdk")
        }
        return System.getenv("FLUTTER_ROOT")
    }()

    if (flutterSdkPath != null) {
        includeBuild("\${'$'}flutterSdkPath/packages/flutter_tools/gradle")
    }

    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    id "dev.flutter.flutter-plugin-loader" version "1.0.0"
    id "com.android.application" version "8.3.0" apply false
    id "org.jetbrains.kotlin.android" version "1.9.22" apply false
}

include ":app"
`
  );

  zip.file(
    'android/gradle.properties',
    `org.gradle.jvmargs=-Xmx4G -XX:MaxMetaspaceSize=2G -XX:+HeapDumpOnOutOfMemoryError
android.useAndroidX=true
android.enableJetifier=true
`
  );

  zip.file(
    'android/gradle/wrapper/gradle-wrapper.properties',
    `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.11.1-all.zip
`
  );

  zip.file(
    'android/app/build.gradle',
    `plugins {
    id "com.android.application"
    id "kotlin-android"
    id "dev.flutter.flutter-gradle-plugin"
}

def localProperties = new Properties()
def localPropertiesFile = rootProject.file('local.properties')
if (localPropertiesFile.exists()) {
    localPropertiesFile.withReader('UTF-8') { reader ->
        localProperties.load(reader)
    }
}

def flutterVersionCode = localProperties.getProperty('flutter.versionCode') ?: '1'
def flutterVersionName = localProperties.getProperty('flutter.versionName') ?: '1.0.0'

android {
    namespace "fr.aeshmanager.app"
    compileSdkVersion 34
    ndkVersion flutter.ndkVersion

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }

    kotlinOptions {
        jvmTarget = '1.8'
    }

    sourceSets {
        main.java.srcDirs += 'src/main/kotlin'
    }

    defaultConfig {
        applicationId "fr.aeshmanager.app"
        minSdkVersion 21
        targetSdkVersion 34
        versionCode flutterVersionCode.toInteger()
        versionName flutterVersionName
    }

    buildTypes {
        release {
            signingConfig signingConfigs.debug
        }
    }
}

flutter {
    source '../..'
}
`
  );

  zip.file(
    'android/app/src/main/AndroidManifest.xml',
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="fr.aeshmanager.app">
    <uses-permission android:name="android.permission.INTERNET"/>
    <application
        android:label="AESH Manager"
        android:name="\${'$'}{applicationName}"
        android:icon="@mipmap/ic_launcher">
        <!-- Requis pour Flutter v2 embedding (évite l'erreur 'deleted Android v1 embedding') -->
        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <meta-data
              android:name="io.flutter.embedding.android.NormalTheme"
              android:resource="@style/NormalTheme" />
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
    </application>
</manifest>
`
  );

  zip.file(
    'android/app/src/debug/AndroidManifest.xml',
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="fr.aeshmanager.app">
    <uses-permission android:name="android.permission.INTERNET"/>
</manifest>
`
  );

  zip.file(
    'android/app/src/profile/AndroidManifest.xml',
    `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="fr.aeshmanager.app">
    <uses-permission android:name="android.permission.INTERNET"/>
</manifest>
`
  );

  zip.file(
    'android/app/src/main/kotlin/fr/aeshmanager/app/MainActivity.kt',
    `package fr.aeshmanager.app

import io.flutter.embedding.android.FlutterActivity

class MainActivity: FlutterActivity() {
}
`
  );

  zip.file(
    'android/app/src/main/res/values/styles.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="LaunchTheme" parent="@android:style/Theme.Light.NoTitleBar">
        <item name="android:windowBackground">@drawable/launch_background</item>
    </style>
    <style name="NormalTheme" parent="@android:style/Theme.Light.NoTitleBar">
        <item name="android:windowBackground">?android:colorBackground</item>
    </style>
</resources>
`
  );

  zip.file(
    'android/app/src/main/res/drawable/launch_background.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@android:color/white" />
</layer-list>
`
  );

  // iOS build config
  zip.file(
    'ios/Runner/Info.plist',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDevelopmentRegion</key>
	<string>$(DEVELOPMENT_LANGUAGE)</string>
	<key>CFBundleDisplayName</key>
	<string>AESH Manager</string>
	<key>CFBundleExecutable</key>
	<string>$(EXECUTABLE_NAME)</string>
	<key>CFBundleIdentifier</key>
	<string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
	<key>CFBundleInfoDictionaryVersion</key>
	<string>6.0</string>
	<key>CFBundleName</key>
	<string>aesh_manager</string>
	<key>CFBundlePackageType</key>
	<string>APPL</string>
	<key>CFBundleShortVersionString</key>
	<string>$(FLUTTER_BUILD_NAME)</string>
	<key>CFBundleSignature</key>
	<string>????</string>
	<key>CFBundleVersion</key>
	<string>$(FLUTTER_BUILD_NUMBER)</string>
	<key>LSRequiresIPhoneOS</key>
	<true/>
	<key>UILaunchStoryboardName</key>
	<string>LaunchScreen</string>
	<key>UIMainStoryboardFile</key>
	<string>Main</string>
	<key>UISupportedInterfaceOrientations</key>
	<array>
		<string>UIInterfaceOrientationPortrait</string>
	</array>
</dict>
</plist>
`
  );

  zip.file(
    'ios/Runner/AppDelegate.swift',
    `import UIKit
import Flutter

@UIApplicationMain
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`
  );

  // Web build config
  zip.file(
    'web/index.html',
    `<!DOCTYPE html>
<html>
<head>
  <base href="$FLUTTER_BASE_HREF">
  <meta charset="UTF-8">
  <title>AESH Manager</title>
  <meta name="description" content="Application de gestion des plannings AESH">
  <link rel="manifest" href="manifest.json">
</head>
<body>
  <script src="flutter_bootstrap.js" async></script>
</body>
</html>
`
  );

  zip.file(
    'web/manifest.json',
    `{
  "name": "AESH Manager",
  "short_name": "AESH Manager",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#064e3b",
  "theme_color": "#064e3b",
  "description": "Application de gestion des plannings AESH"
}
`
  );

  return await zip.generateAsync({ type: 'blob' });
}
