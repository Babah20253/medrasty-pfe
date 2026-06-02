Documentation Concept

🎯 Introduction

Le SuperAdmin est l’administrateur principal de toute la plateforme éducative.

Il possède un accès global au système et peut gérer :

- les institutions éducatives
- les structures académiques globales
- les utilisateurs
- les statistiques générales
- les paramètres principaux de la plateforme

Le système est conçu comme une plateforme multi-institutions supportant :

- écoles
- universités

🏢 Institution au lieu de School

📌 Important

Le système n’utilise plus la notion :School
Mais une notion plus générale : Institution

🗄️ Table Institutions

📌 Structure
institutions

---

id
name
code
type
phone
logo
director_phone faut qu'il soit un numero mauritanien 8 nomre commence par 4 ou 2 ou 3
director_password
is_active
created_at
updated_at

🏢 Gestion des institutions

Le SuperAdmin peut :

- créer une institution
- modifier une institution
- activer / désactiver une institution
- supprimer une institution
- consulter toutes les institutions
- rechercher une institution
- filtrer par type :
  - écoles
  - universités

👤 Création Institution + Directeur

📌 Workflow

Lors de la création d’une institution :

Le système crée automatiquement L'Institution et director

📋 Formulaire

Institution

- Nom
- Code
- Type
- Adresse
- Téléphone
- Logo

Directeur

- Nom
- Téléphone
- Mot de passe

🔒 Transaction atomique

Toutes les opérations sont exécutées dans une transaction :

- si une étape échoue → rollback complet

# 🔗 Liaison Directeur ↔ Institution

## 🎯 Introduction

Chaque directeur dans le système doit être obligatoirement lié à une seule institution.

Le directeur représente l’administrateur principal de son institution et ne peut gérer que les données liées à celle-ci.

---

# 📌 Principe principal

## Relation

```txt
1 Institution → 1 Directeur principal
```

Chaque directeur appartient à :

- une seule institution
- un seul compte utilisateur
- un seul rôle director

---

# 🔗 Relations

| Table        | Relation       |
| ------------ | -------------- |
| users        | user_id        |
| institutions | institution_id |

---

# 👤 Fonctionnement

Lors de la création d’une institution :

Le système crée automatiquement :

1. Institution
2. User(role = director)
3. DirectorProfile

# 🎓 Workflow Académique Global

## 🎯 Introduction

Le système supporte plusieurs types d’institutions éducatives :

- écoles
- universités

# 🎓 University Academic Structure Management

## 🎯 Introduction

Contrairement aux écoles, les universités possèdent une structure académique plus complexe.

Chaque université peut avoir :

- plusieurs départements
- plusieurs spécialités
- plusieurs modules différents

Cette structure est propre à chaque université.

---

# 📌 Architecture Université

```txt
Institution
 └── Departments
      └── Spécialités
           └── Modules
                └── Subjects
```

---

# 🏛️ Departments

## 🎯 Rôle

Les départements représentent les grandes divisions académiques de l’université.

---

# 🗄️ Table : departments

```sql
departments
-------------
id
institution_id
name
code
created_at
updated_at
```

---

# 📌 Exemples

| Département  |
| ------------ |
| Informatique |
| Gestion      |
| Finance      |

---

# ⚙️ Workflow Create Department

## 👤 Acteur

Director University

---

# 📋 Formulaire Create Department

## 🧾 Champs

| Champ       | Type   |
| ----------- | ------ |
| institution | select |
| name        | text   |
| code        | text   |

---

# 🎨 Form UI

```txt
----------------------------------
| Create Department              |
----------------------------------

Institution:
[ ISCAE ▼               ]

Department Name:
[ Informatique          ]

Code:
[ INFO                  ]

         [ Save ]
```

---

# 🎓 Specialities

## 🎯 Rôle

Les spécialités représentent les branches liées à un département.

---

# 🗄️ Table : specialities

```sql
specialities
--------------
id
department_id
name
code
created_at
updated_at
```

---

# 📌 Exemples

| Département  | Spécialité             |
| ------------ | ---------------------- |
| Informatique | Développement Logiciel |
| Informatique | Réseaux                |
| Gestion      | Comptabilité           |

---

# ⚙️ Workflow Create Speciality

## 👤 Acteur

Director University

---

# 📋 Formulaire Create Speciality

## 🧾 Champs

| Champ       | Type   |
| ----------- | ------ |
| institution | select |
| department  | select |
| name        | text   |
| code        | text   |

---

# 🎨 Form UI

```txt
----------------------------------
| Create Speciality              |
----------------------------------

Institution:
[ ISCAE ▼               ]

Department:
[ Informatique ▼        ]

Speciality Name:
[ Développement Logiciel ]

Code:
[ DEVLOG                ]

         [ Save ]
```

---

# 🔥 Dynamic Filtering

Le système filtre automatiquement les données.

---

# 📌 Exemple

## Lorsque l’utilisateur choisit :

```txt
Institution = ISCAE
```

Le système affiche uniquement :

- les départements de ISCAE

---

## Lorsque l’utilisateur choisit :

```txt
Department = Informatique
```

Le système affiche uniquement :

- les spécialités liées à Informatique

---

# 🧠 Cascading Select System

Le système utilise :

```txt
Dynamic Cascading Selects
```

pour rendre les formulaires plus intelligents.

---

# 📌 Fonctionnement

```txt
Institution
    ↓
Department
    ↓
Speciality
```

Chaque sélection filtre automatiquement la suivante.

---

# 🎯 Avantages

Cette architecture permet :

- organisation académique claire
- séparation des universités
- flexibilité maximale
- modules différents par université
- spécialités personnalisées
- filtrage intelligent

---

# 📌 Exemple Réel

```txt
ISCAE
 └── Informatique
      ├── Développement Logiciel
      ├── Réseaux
      └── Intelligence Artificielle
```

---

# 🔒 Isolation des données

Chaque université ne peut gérer que :

- ses départements
- ses spécialités
- ses modules
- ses matières

---

# 🎯 Résumé

Les universités possèdent une structure académique dynamique basée sur :

```txt
Institution
 → Department
     → Speciality
```

# 🎓 Academic Structure Management

## 🎯 Introduction

Le système supporte deux types d’institutions :

- écoles
- universités

Chaque type possède une structure académique différente.

Le système adapte automatiquement :

- les formulaires
- les menus
- les workflows
- les relations académiques

selon :

```txt
institution.type
```

---

# 🏫 Structure School

```txt
Institution
 └── Cycle
      └── Level
           └── Subjects
```

---

# 🎓 Structure University

```txt
Institution
 └── Department
      └── Speciality
           └── Cycle
                └── Level
                     └── Period
                          └── Module
                               └── Subjects
```

---

# 👑 SuperAdmin Responsibilities

Le SuperAdmin gère globalement :

- academic cycles
- levels
- periods

Ces structures sont utilisées par toutes les institutions.

---

# 📚 Academic Cycles

## 🎯 Rôle

Les cycles représentent les grandes étapes académiques.

---

# 🗄️ Table : academic_cycles

```sql
academic_cycles
----------------
id
name
institution_type
order
created_at
updated_at
```

---

# 📌 Exemples School

| Cycle    |
| -------- |
| Primaire |
| Collège  |
| Lycée    |

---

# 📌 Exemples University

| Cycle    |
| -------- |
| Licence  |
| Master   |
| Doctorat |

---

# ⚙️ Workflow Create Cycle

## 👤 Acteur

SuperAdmin

---

# 📋 Formulaire Create Cycle

## 🧾 Champs

| Champ            | Type   |
| ---------------- | ------ |
| name             | text   |
| institution_type | select |
| order            | number |

---

# 🎨 Form UI

```txt
----------------------------------
| Create Academic Cycle          |
----------------------------------

Name:
[ Licence                ]

Institution Type:
[ university ▼           ]

Order:
[ 1                      ]

         [ Save ]
```

---

# 🎓 Levels

## 🎯 Rôle

Les niveaux appartiennent à un cycle.

---

# 🗄️ Table : levels

```sql
levels
--------
id
cycle_id
name
order
created_at
updated_at
```

---

# 📌 Exemple School

| Cycle    | Levels                  |
| -------- | ----------------------- |
| Primaire | 1ère année → 6ème année |

---

# 📌 Exemple University

| Cycle   | Levels       |
| ------- | ------------ |
| Licence | L1 → L2 → L3 |

---

# ⚙️ Workflow Create Level

## 👤 Acteur

SuperAdmin

---

# 📋 Formulaire Create Level

## 🧾 Champs

| Champ | Type   |
| ----- | ------ |
| cycle | select |
| name  | text   |
| order | number |

---

# 🎨 Form UI

```txt
----------------------------------
| Create Level                   |
----------------------------------

Cycle:
[ Licence ▼             ]

Level Name:
[ L1                    ]

Order:
[ 1                     ]

         [ Save ]
```

---

# 📅 Periods

## 🎯 Rôle

Les périodes représentent :

- semesters
- trimesters

selon le type institution.

---

# 🗄️ Table : periods

```sql
periods
---------
id
level_id
name
type
order
created_at
updated_at
```

---

# 📌 Valeurs type

| Type      |
| --------- |
| semester  |
| trimester |

---

# 📌 Exemple University

| Level | Periods |
| ----- | ------- |
| L1    | S1 + S2 |
| L2    | S3 + S4 |

---

# 📌 Exemple School

| Level | Periods      |
| ----- | ------------ |
| 5ème  | T1 + T2 + T3 |

---

# ⚙️ Workflow Create Period

## 👤 Acteur

SuperAdmin

---

# 📋 Formulaire Create Period

## 🧾 Champs

| Champ | Type   |
| ----- | ------ |
| cycle | select |
| level | select |
| name  | text   |
| type  | select |
| order | number |

---

# 🎨 Form UI — University

```txt
----------------------------------
| Create Period                  |
----------------------------------

Cycle:
[ Licence ▼             ]

Level:
[ L1 ▼                  ]

Name:
[ S1                    ]

Type:
[ semester ▼            ]

Order:
[ 1                     ]

         [ Save ]
```

---

# 🎨 Form UI — School

```txt
----------------------------------
| Create Period                  |
----------------------------------

Cycle:
[ Lycée ▼               ]

Level:
[ 5ème ▼                ]

Name:
[ T1                    ]

Type:
[ trimester ▼           ]

Order:
[ 1                     ]

         [ Save ]
```

---

# 📚 Modules

## 🎯 Rôle

Les modules regroupent plusieurs matières.

Les modules existent uniquement dans les universités.

Chaque module appartient à :

- une université
- un département
- une spécialité
- un cycle
- un level
- une période

---

# 🗄️ Table : modules

```sql
modules
---------
id
institution_id
department_id
speciality_id
level_id
period_id
name
code
created_at
updated_at
```

---

# ⚙️ Workflow Create Module

## 👤 Acteur

Superadmin

---

# 📋 Formulaire Create Module

## 🧾 Champs

| Champ       | Type   |
| ----------- | ------ |
| institution | select |
| department  | select |
| speciality  | select |
| cycle       | select |
| level       | select |
| period      | select |
| name        | text   |
| code        | text   |

---

# 🎨 Form UI

```txt
----------------------------------
| Create Module                  |
----------------------------------

Institution:
[ ISCAE ▼               ]

Department:
[ Informatique ▼        ]

Speciality:
[ Développement ▼       ]

Cycle:
[ Licence ▼             ]

Level:
[ L1 ▼                  ]

Period:
[ S1 ▼                  ]

Module Name:
[ Programmation         ]

Code:
[ INFO101               ]

         [ Save ]
```

---

# 🔥 Dynamic Filtering

Le système filtre automatiquement :

---

# 📌 Exemple

## Lorsque l’utilisateur choisit :

```txt
Institution = ISCAE
```

Le système affiche uniquement :

- départements ISCAE

---

## Lorsque l’utilisateur choisit :

```txt
Department = Informatique
```

Le système affiche uniquement :

- spécialités Informatique

---

## Lorsque l’utilisateur choisit :

```txt
Cycle = Licence
```

Le système affiche uniquement :

- levels Licence

---

## Lorsque l’utilisateur choisit :

```txt
Level = L1
```

Le système affiche uniquement :

- périodes L1

---

# 📖 Subjects

## 🎯 Rôle

Les matières représentent les unités d’enseignement.

---

# 🗄️ Table : subjects

```sql
subjects
----------
id
module_id =null si cune school et module_id !=null pour les universite
level_id
name
coefficient
created_at
updated_at
```

---

# 📌 Fonctionnement

## 🏫 School

Les matières sont liées directement au :

```txt
Level
```

---

## 🎓 University

Les matières sont liées au :

```txt
Module
```

---

# 🎨 Form UI — University Subject

```txt
----------------------------------
| Create Subject                 |
----------------------------------

Institution:
[ ISCAE ▼               ]

Department:
[ Informatique ▼        ]

Speciality:
[ Développement ▼       ]

Cycle:
[ Licence ▼             ]

Level:
[ L1 ▼                  ]

Module:
[ Programmation ▼       ]

Subject Name:
[ Java                  ]

Coefficient:
[ 4                     ]

         [ Save ]
```

---

# 🎨 Form UI — School Subject

```txt
----------------------------------
| Create Subject                 |
----------------------------------

Cycle:
[ Primaire ▼            ]

Level:
[ 1ère année ▼          ]

Subject Name:
[ Mathématiques         ]

Coefficient:
[ 5                     ]

         [ Save ]
```

---

# 🧠 Architecture Advantages

Cette architecture permet :

- support écoles et universités
- workflows dynamiques
- séparation logique
- filtrage intelligent
- structure scalable
- modules spécifiques aux universités

---

# 🎯 Résumé

Le système adapte automatiquement :

- formulaires
- workflows
- relations académiques

selon :

```txt
institution.type
```

Les universités utilisent :

```txt
Department
→ Speciality
→ Module
→ Subject
```

Les écoles utilisent :

```txt
Level
→ Subject
```
