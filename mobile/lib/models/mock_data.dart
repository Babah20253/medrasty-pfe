import 'models.dart';

class MockData {
  static final AppUser parentUser = AppUser(
    id: '1',
    fullName: 'Ahmed Diallo',
    phone: '+22201234567',
    role: UserRole.parent,
    schoolName: 'École Al-Nour',
  );

  static final List<Student> students = [
    const Student(id: 's1', fullName: 'Moussa Diallo',   className: '3ème Année A', cycle: 'Collège', parentPhone: '+22201234567'),
    const Student(id: 's2', fullName: 'Fatima Diallo',   className: '1ère Année B', cycle: 'Lycée',   parentPhone: '+22201234567'),
    const Student(id: 's3', fullName: 'Sara Mint Ahmed', className: '3ème Année A', cycle: 'Collège', parentPhone: '+22207654321'),
    const Student(id: 's4', fullName: 'Omar Ba',         className: '2ème Année C', cycle: 'Collège', parentPhone: '+22209876543'),
    const Student(id: 's5', fullName: 'Aisha Sow',       className: '3ème Année A', cycle: 'Collège', parentPhone: '+22201112233'),
    const Student(id: 's6', fullName: 'Keïta Modibo',    className: '1ère Année A', cycle: 'Lycée',   parentPhone: '+22204445556'),
    const Student(id: 's7', fullName: 'Ndeye Fall',      className: '2ème Année A', cycle: 'Collège', parentPhone: '+22206667778'),
    const Student(id: 's8', fullName: 'Abou Touré',      className: '3ème Année B', cycle: 'Collège', parentPhone: '+22208889990'),
  ];

  static final List<SubjectGrade> grades = [
    const SubjectGrade(subjectName: 'Mathématiques', homeworkScore: 17.5, examScore: 15.0, average: 16.2),
    const SubjectGrade(subjectName: 'Français',      homeworkScore: 12.0, examScore: 14.5, average: 13.2),
    const SubjectGrade(subjectName: 'Sciences',      homeworkScore: 15.0, examScore: 15.0, average: 15.0),
    const SubjectGrade(subjectName: 'Histoire-Géo',  homeworkScore: 14.0, examScore: 13.0, average: 13.5),
    const SubjectGrade(subjectName: 'Anglais',       homeworkScore: 8.5,  examScore: 9.0,  average: 8.7),
    const SubjectGrade(subjectName: 'Arabe',         homeworkScore: 18.0, examScore: 17.0, average: 17.5),
  ];

  static final PeriodReport period1 = PeriodReport(
    periodName: 'Trimestre 1',
    generalAverage: 14.2,
    rank: 4,
    totalStudents: 32,
    subjects: grades,
  );

  static final PeriodReport period2 = PeriodReport(
    periodName: 'Trimestre 2',
    generalAverage: 13.8,
    rank: 6,
    totalStudents: 32,
    subjects: [
      const SubjectGrade(subjectName: 'Mathématiques', homeworkScore: 15.0, examScore: 14.0, average: 14.5),
      const SubjectGrade(subjectName: 'Français',      homeworkScore: 11.5, examScore: 13.0, average: 12.2),
      const SubjectGrade(subjectName: 'Sciences',      homeworkScore: 14.0, examScore: 15.5, average: 14.7),
      const SubjectGrade(subjectName: 'Histoire-Géo',  homeworkScore: 13.0, examScore: 12.5, average: 12.7),
      const SubjectGrade(subjectName: 'Anglais',       homeworkScore: 10.0, examScore: 11.0, average: 10.5),
      const SubjectGrade(subjectName: 'Arabe',         homeworkScore: 16.5, examScore: 16.0, average: 16.2),
    ],
  );

  static final List<Ticket> tickets = [
    Ticket(
      id: 't1',
      reference: '#A1B2C3D4',
      subject: 'Erreur de note en Mathématiques',
      type: TicketType.note,
      status: TicketStatus.unread,
      createdAt: DateTime.now().subtract(const Duration(hours: 2)),
      parentName: 'Ahmed Diallo',
      parentPhone: '+22201234567',
      studentName: 'Moussa Diallo',
      messages: [
        TicketMessage(
          id: 'm1',
          content: 'Je pense que la note du devoir de mathématiques est incorrecte. Mon fils a eu 14 mais il pense mériter plus.',
          isParent: true,
          senderName: 'Ahmed Diallo',
          sentAt: DateTime.now().subtract(const Duration(hours: 2)),
        ),
      ],
    ),
    Ticket(
      id: 't2',
      reference: '#B2C3D4E5',
      subject: 'Demande de certificat de scolarité',
      type: TicketType.document,
      status: TicketStatus.read,
      createdAt: DateTime.now().subtract(const Duration(days: 3)),
      parentName: 'Ahmed Diallo',
      parentPhone: '+22201234567',
      studentName: 'Moussa Diallo',
      messages: [
        TicketMessage(
          id: 'm2',
          content: 'Bonjour, j\'ai besoin d\'un certificat de scolarité pour l\'inscription à la bibliothèque municipale.',
          isParent: true,
          senderName: 'Ahmed Diallo',
          sentAt: DateTime.now().subtract(const Duration(days: 3)),
        ),
        TicketMessage(
          id: 'm3',
          content: 'Bonjour M. Diallo, votre demande est en cours de traitement. Le document sera prêt dans 2 jours.',
          isParent: false,
          senderName: 'Secrétaire',
          sentAt: DateTime.now().subtract(const Duration(days: 2, hours: 5)),
        ),
      ],
    ),
    Ticket(
      id: 't3',
      reference: '#C3D4E5F6',
      subject: 'Absence injustifiée du 5 juin',
      type: TicketType.absence,
      status: TicketStatus.resolved,
      createdAt: DateTime.now().subtract(const Duration(days: 5)),
      parentName: 'Fatima Mint',
      parentPhone: '+22207654321',
      studentName: 'Sara Mint Ahmed',
      messages: [],
    ),
    Ticket(
      id: 't4',
      reference: '#D4E5F6G7',
      subject: 'Plainte concernant le comportement en classe',
      type: TicketType.complaint,
      status: TicketStatus.closed,
      createdAt: DateTime.now().subtract(const Duration(days: 10)),
      parentName: 'Omar Ba',
      parentPhone: '+22209876543',
      studentName: 'Omar Ba',
      messages: [],
    ),
  ];

  static final List<AppNotification> notifications = [
    AppNotification(
      id: 'n1',
      title: 'Nouvelle note en Mathématiques',
      body: 'Moussa Diallo a obtenu 16.5/20 au devoir de Mathématiques.',
      type: 'note',
      isRead: false,
      createdAt: DateTime.now().subtract(const Duration(hours: 2)),
      studentName: 'Moussa Diallo',
    ),
    AppNotification(
      id: 'n2',
      title: 'Absence signalée',
      body: 'Une absence a été enregistrée pour Moussa Diallo le 8 juin à 8h00.',
      type: 'absence',
      isRead: false,
      createdAt: DateTime.now().subtract(const Duration(hours: 5)),
      studentName: 'Moussa Diallo',
    ),
    AppNotification(
      id: 'n3',
      title: 'Message de l\'enseignant',
      body: 'M. Diallo vous a envoyé un message concernant les devoirs du trimestre.',
      type: 'message',
      isRead: true,
      createdAt: DateTime.now().subtract(const Duration(days: 1)),
      studentName: 'Moussa Diallo',
    ),
  ];

  static final List<Announcement> announcements = [
    Announcement(
      id: 'a1',
      title: 'Réunion parents-professeurs',
      content: 'Une réunion parents-professeurs est organisée le jeudi 12 juin à 18h00 dans la salle principale.',
      createdAt: DateTime.now().subtract(const Duration(days: 1)),
      source: 'École Al-Nour',
    ),
    Announcement(
      id: 'a2',
      title: 'Calendrier des examens finaux',
      content: 'Les examens finaux du 3ème trimestre auront lieu du 25 au 30 juin. Préparez-vous bien!',
      createdAt: DateTime.now().subtract(const Duration(days: 3)),
      source: 'Direction',
    ),
    Announcement(
      id: 'a3',
      title: 'Fermeture exceptionnelle',
      content: 'L\'établissement sera fermé le vendredi 14 juin pour la fête nationale.',
      createdAt: DateTime.now().subtract(const Duration(days: 5)),
      source: 'Administration',
    ),
  ];

  static final List<Absence> absences = [
    Absence(
      id: 'ab1',
      student: students[0],
      status: AbsenceStatus.absent,
      dateTime: DateTime.now().subtract(const Duration(hours: 3)),
    ),
    Absence(
      id: 'ab2',
      student: students[2],
      status: AbsenceStatus.late,
      dateTime: DateTime.now().subtract(const Duration(hours: 4)),
    ),
    Absence(
      id: 'ab3',
      student: students[3],
      status: AbsenceStatus.justified,
      dateTime: DateTime.now().subtract(const Duration(hours: 5)),
      reason: 'Maladie — certificat fourni',
    ),
  ];

  static final List<SchoolClass> classes = [
    const SchoolClass(id: 'c1', name: '3ème Année A', studentCount: 24, subject: 'Mathématiques'),
    const SchoolClass(id: 'c2', name: '3ème Année B', studentCount: 26, subject: 'Mathématiques'),
    const SchoolClass(id: 'c3', name: '2ème Année A', studentCount: 22, subject: 'Mathématiques'),
  ];
}
