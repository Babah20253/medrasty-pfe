# Endpoints Parent — par type d'institution

> **Auth requise** : `Authorization: Bearer <access_token>` sur tous les endpoints.
> Un parent ne voit **que** les données de ses propres enfants.

---

## AUTHENTIFICATION (École + Université)

### POST `/api/accounts/login/`

**Request :**
```json
{
  "phone": "12345678",
  "password": "motdepasse"
}
```

**Response :**
```json
{
  "refresh": "eyJ...",
  "access": "eyJ...",
  "role": "parent",
  "school_id": 5,
  "school_type": "school",
  "user": {
    "id": 12,
    "phone": "12345678",
    "full_name": "Ahmed Ould Mohamed",
    "profile_photo": "http://localhost:8000/media/photos/photo.jpg"
  }
}
```

---

### POST `/api/token/refresh/`

**Request :**
```json
{
  "refresh": "eyJ..."
}
```

**Response :**
```json
{
  "access": "eyJ..."
}
```

---

## PROFIL (École + Université)

### GET `/api/accounts/users/me/`

**Response :**
```json
{
  "id": 12,
  "full_name": "Ahmed Ould Mohamed",
  "phone": "12345678",
  "role": "parent",
  "profile_photo": "http://localhost:8000/media/photos/photo.jpg",
  "school_id": 5,
  "school_name": "École Ejyal Al Moustakbal",
  "school_type": "school",
  "school_logo": "http://localhost:8000/media/schools/logos/logo.png"
}
```

---

## ENFANTS (École + Université)

### GET `/api/academics/students/my-children/`

**Response :**
```json
[
  {
    "id": 3,
    "full_name": "Mohamed Ahmed",
    "student_type": "school_student",
    "registration_number": "2024-001",
    "call_number": 12,
    "school_id": 5,
    "school_type": "school",
    "class_id": 8,
    "class_name": "6ème A",
    "level_name": "6ème",
    "school_cycle": "college",
    "department": null,
    "specialty": null,
    "cycle": null,
    "cycle_level": null
  }
]
```

> Pour université : `student_type` = `"university_student"`, `department`, `specialty`, `cycle`, `cycle_level` sont renseignés.

---

### GET `/api/academics/students/my-child-profile/?student_id=3`

**Query params :** `student_id` (optionnel — prend le premier enfant par défaut)

**Response :**
```json
{
  "active_student": {
    "id": 3,
    "full_name": "Mohamed Ahmed",
    "gender": "M",
    "birth_date": "2012-04-15",
    "student_type": "school_student",
    "registration_number": "2024-001",
    "call_number": 12,
    "class_id": 8,
    "class_name": "6ème A",
    "level_name": "6ème",
    "school_cycle": "college",
    "department": null,
    "specialty": null,
    "cycle": null,
    "cycle_level": null,
    "academic_year_id": 2,
    "academic_year": "2024-2025"
  },
  "children_count": 2,
  "is_university_self_account": false
}
```

---

### GET `/api/academics/students/parent-dashboard/`

**Response :**
```json
{
  "children_count": 2,
  "unread_notifications": 3,
  "children": [
    {
      "id": 3,
      "full_name": "Mohamed Ahmed",
      "school_type": "school",
      "academic_year_id": 2,
      "academic_year_name": "2024-2025",
      "class_name": "6ème A",
      "level_name": "6ème",
      "school_cycle": "college",
      "absences_today": 0,
      "incidents_count": 1,
      "period_averages": [
        {
          "period_id": 1,
          "period_name": "Trimestre 1",
          "academic_year_id": 2,
          "general_average": "13.50",
          "rank": 5,
          "class_size": 28
        }
      ]
    }
  ]
}
```

---

## NOTES (École + Université)

### GET `/api/operations/grades/`

**Response :**
```json
[
  {
    "id": 45,
    "student": 3,
    "structured_subject": 12,
    "academic_year": 2,
    "period": 1,
    "type": "test",
    "test_number": 1,
    "value": "14.00",
    "entered_by": 7,
    "created_at": "2025-01-10T09:30:00Z"
  }
]
```

---

### GET `/api/operations/grades/student/{id}/summary/?period_id=1`

**Query params :** `period_id` (optionnel)

**Response :**
```json
{
  "student_id": 3,
  "student_name": "Mohamed Ahmed",
  "level": "6ème",
  "general_average": 13.75,
  "details": [
    {
      "subject_id": 5,
      "subject_name": "Mathématiques",
      "period_id": 1,
      "period_name": "Trimestre 1",
      "test_average": 14.5,
      "exam": 13.0,
      "subject_average": 13.83,
      "coefficient": 3.0
    }
  ]
}
```

---

## BULLETIN SCOLAIRE (École uniquement)

### GET `/api/operations/grades/student/{id}/report-card/`

**Query params (obligatoires) :** `academic_year_id` + `period_id`

**Response :**
```json
{
  "id": 10,
  "student": 3,
  "student_name": "Mohamed Ahmed",
  "academic_year": 2,
  "period": 1,
  "period_name": "Trimestre 1",
  "school_class": 8,
  "cycle": "college",
  "level": "6ème",
  "class_name": "6ème A",
  "general_average": "13.50",
  "rank": 5,
  "class_size": 28,
  "absences_count": 2,
  "status": "valid",
  "is_complete": true,
  "generated_at": "2025-02-01T10:00:00Z",
  "lines": [
    {
      "id": 20,
      "subject": 5,
      "subject_name": "Mathématiques",
      "coefficient": "3.00",
      "test_1": "15.00",
      "test_2": "14.00",
      "test_3": null,
      "exam": "13.00",
      "test_average": "14.50",
      "subject_average": "13.83",
      "status": "valid"
    }
  ]
}
```

---

### GET `/api/operations/grades/student/{id}/report-card/pdf/`

**Query params (obligatoires) :** `academic_year_id` + `period_id`

**Response :** Fichier PDF binaire — `Content-Type: application/pdf`

---

## ABSENCES (École + Université)

### GET `/api/operations/absences/`

**Query params (tous optionnels) :**
```
date=2025-01-15
student_id=3
is_justified=false
page=1
page_size=20
```

**Response :**
```json
{
  "count": 5,
  "page": 1,
  "page_size": 20,
  "results": [
    {
      "id": 8,
      "student": 3,
      "student_name": "Mohamed Ahmed",
      "class_name": "6ème A",
      "date": "2025-01-15",
      "recorded_by": 7,
      "is_justified": false,
      "proof_document": null,
      "structured_subject": 12,
      "structured_subject_name": "Mathématiques",
      "created_at": "2025-01-15T08:00:00Z"
    }
  ]
}
```

---

## INCIDENTS (École + Université)

### GET `/api/operations/incidents/`

**Query params (tous optionnels) :**
```
student_id=3
severity=low|medium|high
date=2025-01-15
page=1
page_size=20
```

**Response :**
```json
{
  "count": 1,
  "page": 1,
  "page_size": 20,
  "results": [
    {
      "id": 4,
      "student": 3,
      "recorded_by": 7,
      "title": "Retard répété",
      "description": "L'élève est en retard pour la 3ème fois ce mois.",
      "severity": "medium",
      "date": "2025-01-14",
      "created_at": "2025-01-14T08:15:00Z"
    }
  ]
}
```

---

## NOTIFICATIONS (École + Université)

### GET `/api/notifications/inbox/`

**Query params :** `q` (recherche), `page`, `page_size`

**Response :**
```json
{
  "count": 3,
  "page": 1,
  "page_size": 20,
  "num_pages": 1,
  "unread_count": 2,
  "results": [
    {
      "id": 15,
      "announcement": {
        "id": 7,
        "title": "Réunion parents-professeurs",
        "message": "La réunion aura lieu le 20 janvier à 17h.",
        "target_audience": "parents",
        "created_by_name": "M. Diallo",
        "created_by_photo": null,
        "sent_at": "2025-01-10T12:00:00Z",
        "attachments": []
      },
      "is_read": false,
      "read_at": null,
      "created_at": "2025-01-10T12:00:00Z"
    }
  ]
}
```

---

### POST `/api/notifications/inbox/{id}/mark-read/`

**Response :**
```json
{ "detail": "Notification marquée comme lue." }
```

---

### POST `/api/notifications/inbox/mark-all-read/`

**Response :**
```json
{ "updated": 2 }
```

---

### GET `/api/notifications/event-notifications/`

**Query params :** `category=absence|incident|other`, `page`, `page_size`

**Response :**
```json
{
  "count": 2,
  "page": 1,
  "page_size": 20,
  "num_pages": 1,
  "unread_count": 1,
  "results": [
    {
      "id": 9,
      "category": "absence",
      "title": "Absence enregistrée",
      "message": "Mohamed Ahmed a été absent le 15/01/2025.",
      "metadata": { "date": "2025-01-15", "is_justified": false },
      "student": 3,
      "student_name": "Mohamed Ahmed",
      "teacher_name": "M. Ba",
      "is_read": false,
      "read_at": null,
      "created_at": "2025-01-15T08:05:00Z"
    }
  ]
}
```

---

## RÉCLAMATIONS / TICKETS (École + Université)

### GET `/api/reclamations/parent/tickets/`

**Query params :** `type`, `status`, `page`, `page_size`

**Response :**
```json
{
  "count": 1,
  "page": 1,
  "page_size": 20,
  "num_pages": 1,
  "results": [
    {
      "id": 2,
      "reference": "TKT-2025-002",
      "subject": "Problème de note",
      "ticket_type": "complaint",
      "status": "read",
      "parent_name": "Ahmed Ould Mohamed",
      "parent_phone": "12345678",
      "student_name": "Mohamed Ahmed",
      "is_parent_blocked": false,
      "created_at": "2025-01-12T14:30:00Z"
    }
  ]
}
```

---

### POST `/api/reclamations/parent/tickets/`

> Requête `multipart/form-data` si pièces jointes, sinon `application/json`.

**Request :**
```json
{
  "ticket_type": "complaint",
  "subject": "Problème de note en mathématiques",
  "student": 3,
  "message": "La note de mon fils au test 2 semble incorrecte."
}
```
*(+ champs fichiers optionnels : `images`, `pdfs`, `audios`)*

**Response :**
```json
{
  "id": 2,
  "reference": "TKT-2025-002",
  "subject": "Problème de note en mathématiques",
  "ticket_type": "complaint",
  "status": "unread",
  "parent_name": "Ahmed Ould Mohamed",
  "parent_phone": "12345678",
  "student_name": "Mohamed Ahmed",
  "assigned_to": null,
  "assigned_to_name": null,
  "is_parent_blocked": false,
  "messages": [
    {
      "id": 1,
      "sender": 12,
      "sender_name": "Ahmed Ould Mohamed",
      "sender_role": "parent",
      "body": "La note de mon fils au test 2 semble incorrecte.",
      "attachments": [],
      "created_at": "2025-01-12T14:30:00Z"
    }
  ],
  "created_at": "2025-01-12T14:30:00Z",
  "updated_at": "2025-01-12T14:30:00Z"
}
```

---

### POST `/api/reclamations/parent/tickets/{id}/reply/`

**Request :**
```json
{
  "body": "Merci de vérifier svp."
}
```
*(+ champs fichiers optionnels : `images`, `pdfs`, `audios`)*

**Response :**
```json
{
  "id": 2,
  "sender": 12,
  "sender_name": "Ahmed Ould Mohamed",
  "sender_role": "parent",
  "body": "Merci de vérifier svp.",
  "attachments": [],
  "created_at": "2025-01-12T15:00:00Z"
}
```

---

## RÉSUMÉ PAR TYPE

| Endpoint | École | Université |
|---|:---:|:---:|
| POST `/api/accounts/login/` | ✅ | ✅ |
| GET `/api/accounts/users/me/` | ✅ | ✅ |
| GET `/api/academics/students/my-children/` | ✅ | ✅ |
| GET `/api/academics/students/my-child-profile/` | ✅ | ✅ |
| GET `/api/academics/students/parent-dashboard/` | ✅ | ✅ |
| GET `/api/operations/grades/` | ✅ | ✅ |
| GET `/api/operations/grades/student/{id}/summary/` | ✅ | ✅ |
| GET `/api/operations/grades/student/{id}/report-card/` | ✅ | ❌ |
| GET `/api/operations/grades/student/{id}/report-card/pdf/` | ✅ | ❌ |
| GET `/api/operations/absences/` | ✅ | ✅ |
| GET `/api/operations/incidents/` | ✅ | ✅ |
| GET `/api/notifications/inbox/` | ✅ | ✅ |
| GET `/api/notifications/event-notifications/` | ✅ | ✅ |
| GET `/api/reclamations/parent/tickets/` | ✅ | ✅ |
| POST `/api/reclamations/parent/tickets/` | ✅ | ✅ |
| POST `/api/reclamations/parent/tickets/{id}/reply/` | ✅ | ✅ |
