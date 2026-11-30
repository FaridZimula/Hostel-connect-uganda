import {
  Hostel,
  Offer,
  User,
  Lead,
  SubscriptionPlan,
  UserSubscription,
  PaymentTransaction,
  Review,
  Report,
  AuditLog
} from '@/types';

// In-memory persistent state store for mock / runtime operations
export interface AppDatabase {
  users: User[];
  hostels: Hostel[];
  offers: Offer[];
  leads: Lead[];
  plans: SubscriptionPlan[];
  subscriptions: UserSubscription[];
  payments: PaymentTransaction[];
  reviews: Review[];
  reports: Report[];
  auditLogs: AuditLog[];
}

export const INITIAL_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan_custodian_standard',
    role: 'custodian',
    name: 'Custodian Semester Pass',
    priceUgx: 50000, // 50,000 UGX per hostel per semester
    hostelCap: 1,
    durationDays: 120,
    features: [
      'Official Verified Owner badge',
      'Authoritative rent and room availability controls',
      'Approve & manage broker agents',
      'Full lead analytics (WhatsApp, Calls, Saves)',
      'Direct phone & WhatsApp contact on listing'
    ]
  }
];

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin_1',
    phone: '+256700000001',
    name: 'Sarah Akello (Admin)',
    email: 'admin@hostelconnect.ug',
    role: 'admin',
    adminRole: 'superadmin',
    status: 'active',
    isVerified: true,
    createdAt: '2026-01-01T08:00:00Z'
  },
  {
    id: 'usr_custodian_olympia',
    phone: '+256772111222',
    name: 'Patrick Mukasa',
    email: 'olympia@hostels.ug',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Olympia Hostels Ltd',
    idNumber: 'CM8920199201X',
    createdAt: '2026-01-10T10:00:00Z'
  },
  {
    id: 'usr_custodian_douglas',
    phone: '+256701333444',
    name: 'Grace Namubiru',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Douglas Villa Management',
    createdAt: '2026-01-12T11:30:00Z'
  },
  {
    id: 'usr_custodian_nana',
    phone: '+256774222555',
    name: 'Sarah Kiconco',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Nana Executive Residence',
    createdAt: '2026-01-14T09:00:00Z'
  },
  {
    id: 'usr_custodian_nakawa',
    phone: '+256702888333',
    name: 'David Ssewanyana',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Nakawa Royal Suites',
    createdAt: '2026-01-16T10:30:00Z'
  },
  {
    id: 'usr_custodian_jb',
    phone: '+256772999111',
    name: 'John Baptist Mugalu',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'JB Hostel Management',
    createdAt: '2026-01-18T10:00:00Z'
  },
  {
    id: 'usr_custodian_akamwesi',
    phone: '+256703444555',
    name: 'Ronald Tumwine',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Akamwesi Complexes Ltd',
    createdAt: '2026-01-19T11:00:00Z'
  },
  {
    id: 'usr_custodian_valley',
    phone: '+256782666777',
    name: 'Esther Nabukenya',
    role: 'custodian',
    status: 'active',
    isVerified: true,
    businessName: 'Valley Courts Residence',
    createdAt: '2026-01-20T12:00:00Z'
  },
  {
    id: 'usr_broker_brian',
    phone: '+256755888999',
    name: 'Brian Kigozi (Campus Scout)',
    role: 'broker',
    status: 'active',
    isVerified: true,
    idNumber: 'CM9901234455A',
    scoutCount: 4,
    createdAt: '2026-01-15T14:00:00Z'
  },
  {
    id: 'usr_student_mary',
    phone: '+256788555666',
    name: 'Mary Atuhaire',
    email: 'mary.atuhaire@students.mak.ac.ug',
    role: 'student',
    status: 'active',
    isVerified: true,
    university: 'Makerere University',
    course: 'BSc Software Engineering (Year 2)',
    createdAt: '2026-02-01T09:15:00Z'
  }
];

export const INITIAL_HOSTELS: Hostel[] = [
  {
    id: 'hst_olympia',
    name: 'Olympia Hostel',
    normalizedName: 'olympia',
    description: 'Premier student residence in Kikoni offering spacious modern self-contained rooms, 24/7 standby generator, high-speed WiFi, gym, swimming pool, and tight security with CCTV.',
    lat: 0.3345,
    lng: 32.5621,
    address: 'Kikoni, off Sir Apollo Kaggwa Road',
    landmark: 'Behind Makerere College School sports grounds',
    area: 'Kikoni',
    campus: 'Makerere University',
    distanceCampusApprox: '4 min walk to Makerere Western Gate',
    status: 'claimed',
    verifiedOwnerId: 'usr_custodian_olympia',
    scoutUserId: 'usr_broker_brian',
    ratingAvg: 4.8,
    ratingCount: 38,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'meals', 'shuttle', 'gym'],
    photos: [
      {
        id: 'p1',
        url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
        caption: 'Olympia Front Exterior & Compound',
        isCover: true,
        order: 1
      },
      {
        id: 'p2',
        url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
        caption: 'Spacious Self-contained Single Room',
        isCover: false,
        order: 2
      },
      {
        id: 'p3',
        url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
        caption: 'Study desk & wardrobe area',
        isCover: false,
        order: 3
      }
    ],
    rooms: [
      {
        id: 'rm_oly_single_sc',
        hostelId: 'hst_olympia',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 1800000,
        roomsTotal: 60,
        roomsAvailable: 8,
        updatedAt: '2026-02-05T12:00:00Z',
        updatedBy: 'usr_custodian_olympia'
      },
      {
        id: 'rm_oly_double_sc',
        hostelId: 'hst_olympia',
        name: 'Double Self-Contained',
        type: 'self_contained_double',
        rentUgx: 1250000,
        roomsTotal: 80,
        roomsAvailable: 14,
        updatedAt: '2026-02-05T12:00:00Z',
        updatedBy: 'usr_custodian_olympia'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-05T12:00:00Z',
    createdAt: '2026-01-10T10:00:00Z',
    viewCount: 1420,
    saveCount: 312
  },
  {
    id: 'hst_douglas',
    name: 'Douglas Villa Hostel',
    normalizedName: 'douglas',
    description: 'Renowned vibrant student hostel in Kikoni known for strong student community, shuttle service to campus, constant water reservoir, clean cafeteria, and study halls.',
    lat: 0.3361,
    lng: 32.5645,
    address: 'Kikoni B, Near Caltec Academy',
    landmark: 'Adjacent to St. Marys Hall',
    area: 'Kikoni',
    campus: 'Makerere University',
    distanceCampusApprox: '7 min walk / free shuttle every 20 mins',
    status: 'claimed',
    verifiedOwnerId: 'usr_custodian_douglas',
    ratingAvg: 4.5,
    ratingCount: 29,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'meals', 'shuttle'],
    photos: [
      {
        id: 'p4',
        url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
        caption: 'Douglas Villa Main Block',
        isCover: true,
        order: 1
      },
      {
        id: 'p5',
        url: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef3?auto=format&fit=crop&w=1000&q=80',
        caption: 'Double room with balcony',
        isCover: false,
        order: 2
      },
      {
        id: 'p6',
        url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
        caption: 'Reading room & common area',
        isCover: false,
        order: 3
      }
    ],
    rooms: [
      {
        id: 'rm_doug_single',
        hostelId: 'hst_douglas',
        name: 'Single Room',
        type: 'single',
        rentUgx: 1100000,
        roomsTotal: 40,
        roomsAvailable: 5,
        updatedAt: '2026-02-04T10:00:00Z',
        updatedBy: 'usr_custodian_douglas'
      },
      {
        id: 'rm_doug_double',
        hostelId: 'hst_douglas',
        name: 'Double Room',
        type: 'double',
        rentUgx: 850000,
        roomsTotal: 90,
        roomsAvailable: 19,
        updatedAt: '2026-02-04T10:00:00Z',
        updatedBy: 'usr_custodian_douglas'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-04T10:00:00Z',
    createdAt: '2026-01-12T11:30:00Z',
    viewCount: 980,
    saveCount: 195
  },
  {
    id: 'hst_dreamworld',
    name: 'Dream World Hostel',
    normalizedName: 'dream world',
    description: 'Executive student living in Nakawa just a stone throw away from MUBS main entrance. Features quiet study suites, backup solar & power, and on-site canteen.',
    lat: 0.3298,
    lng: 32.6178,
    address: 'Nakawa Kinawataka Road',
    landmark: 'Opposite MUBS Small Gate',
    area: 'Nakawa',
    campus: 'MUBS',
    distanceCampusApprox: '3 min walk to MUBS Small Gate',
    status: 'unclaimed',
    approvalStatus: 'pending',
    scoutUserId: 'usr_broker_brian',
    ratingAvg: 4.6,
    ratingCount: 16,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'meals'],
    photos: [
      {
        id: 'p7',
        url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
        caption: 'Dream World Hostel Building',
        isCover: true,
        order: 1
      },
      {
        id: 'p8',
        url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80',
        caption: 'Room interior with natural lighting',
        isCover: false,
        order: 2
      },
      {
        id: 'p9',
        url: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1000&q=80',
        caption: 'Balcony view of Nakawa hills',
        isCover: false,
        order: 3
      }
    ],
    rooms: [
      {
        id: 'rm_dw_single',
        hostelId: 'hst_dreamworld',
        name: 'Single Room',
        type: 'single',
        rentUgx: 1300000,
        roomsTotal: 30,
        roomsAvailable: 4,
        updatedAt: '2026-02-02T09:00:00Z',
        updatedBy: 'usr_broker_brian'
      },
      {
        id: 'rm_dw_double',
        hostelId: 'hst_dreamworld',
        name: 'Double Room',
        type: 'double',
        rentUgx: 950000,
        roomsTotal: 45,
        roomsAvailable: 7,
        updatedAt: '2026-02-02T09:00:00Z',
        updatedBy: 'usr_broker_brian'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-02T09:00:00Z',
    createdAt: '2026-01-18T14:20:00Z',
    viewCount: 750,
    saveCount: 140
  },
  {
    id: 'hst_baskon',
    name: 'Baskon Hostel',
    normalizedName: 'baskon',
    description: 'Serene and affordable accommodation in Banda for Kyambogo University students. Ample security, secure motorcycle parking, reliable water pump, and fast internet.',
    lat: 0.3512,
    lng: 32.6321,
    address: 'Banda Zone 2, Near Kyambogo East Gate',
    landmark: 'Behind Banda Catholic Church',
    area: 'Banda',
    campus: 'Kyambogo University',
    distanceCampusApprox: '6 min walk to East Gate',
    status: 'unclaimed',
    ratingAvg: 4.3,
    ratingCount: 11,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p10',
        url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
        caption: 'Baskon Hostel compound',
        isCover: true,
        order: 1
      },
      {
        id: 'p11',
        url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
        caption: 'Clean student room layout',
        isCover: false,
        order: 2
      },
      {
        id: 'p12',
        url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80',
        caption: 'Shared kitchen and washing bay',
        isCover: false,
        order: 3
      }
    ],
    rooms: [
      {
        id: 'rm_bas_single',
        hostelId: 'hst_baskon',
        name: 'Single Room',
        type: 'single',
        rentUgx: 800000,
        roomsTotal: 25,
        roomsAvailable: 3,
        updatedAt: '2026-02-01T15:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_bas_double',
        hostelId: 'hst_baskon',
        name: 'Double Room',
        type: 'double',
        rentUgx: 600000,
        roomsTotal: 50,
        roomsAvailable: 11,
        updatedAt: '2026-02-01T15:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-01T15:00:00Z',
    createdAt: '2026-01-20T16:00:00Z',
    viewCount: 520,
    saveCount: 88
  },
  {
    id: 'hst_mukono_haven',
    name: 'Mukono Scholars Haven',
    normalizedName: 'mukono scholars haven',
    description: 'Peaceful student residence in Kauga, walking distance to Uganda Christian University main gate. Features tiled rooms, borehole water backup, and fenced 24/7 security.',
    lat: 0.3545,
    lng: 32.7422,
    address: 'Kauga Road, Mukono',
    landmark: 'Near UCU Bishop Tucker Gate',
    area: 'Kauga',
    campus: 'Uganda Christian University',
    distanceCampusApprox: '5 min walk to UCU Main Gate',
    status: 'unclaimed',
    ratingAvg: 4.4,
    ratingCount: 14,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi'],
    photos: [
      {
        id: 'p13',
        url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1000&q=80',
        caption: 'Mukono Scholars Haven Courtyard',
        isCover: true,
        order: 1
      },
      {
        id: 'p14',
        url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
        caption: 'Bright furnished single room',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_muk_single',
        hostelId: 'hst_mukono_haven',
        name: 'Single Room',
        type: 'single',
        rentUgx: 900000,
        roomsTotal: 32,
        roomsAvailable: 6,
        updatedAt: '2026-02-02T12:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_muk_double',
        hostelId: 'hst_mukono_haven',
        name: 'Double Room',
        type: 'double',
        rentUgx: 650000,
        roomsTotal: 40,
        roomsAvailable: 9,
        updatedAt: '2026-02-02T12:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-02T12:00:00Z',
    createdAt: '2026-01-22T10:00:00Z',
    viewCount: 410,
    saveCount: 72
  },
  {
    id: 'hst_kansanga_heights',
    name: 'Kansanga Crest Hostel',
    normalizedName: 'kansanga crest',
    description: 'Modern accommodation tailored for KIU students along Ggaba Road. Offers steady water supply, fast WiFi zones, reading lounges, and guarded entry.',
    lat: 0.2898,
    lng: 32.6034,
    address: 'Kansanga, off Ggaba Road',
    landmark: 'Opposite KIU Main Campus Junction',
    area: 'Kansanga',
    campus: 'KIU',
    distanceCampusApprox: '4 min walk to KIU Gate',
    status: 'unclaimed',
    ratingAvg: 4.5,
    ratingCount: 19,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p15',
        url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
        caption: 'Kansanga Crest Exterior',
        isCover: true,
        order: 1
      },
      {
        id: 'p16',
        url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
        caption: 'Self-contained student suite',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_kan_single',
        hostelId: 'hst_kansanga_heights',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 950000,
        roomsTotal: 28,
        roomsAvailable: 5,
        updatedAt: '2026-02-03T11:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_kan_double',
        hostelId: 'hst_kansanga_heights',
        name: 'Double Room',
        type: 'double',
        rentUgx: 700000,
        roomsTotal: 36,
        roomsAvailable: 10,
        updatedAt: '2026-02-03T11:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-03T11:00:00Z',
    createdAt: '2026-01-24T13:00:00Z',
    viewCount: 490,
    saveCount: 95
  },
  {
    id: 'hst_nana',
    name: 'Nana Executive Residence',
    normalizedName: 'nana executive',
    description: 'Direct custodian-managed girls residence near Makerere University offering quiet study suites, biometric gate security, shuttle drops, and 24/7 warden support.',
    lat: 0.3318,
    lng: 32.5662,
    address: 'Kagugube Road, Makerere',
    landmark: 'Near Makerere Main Gate Roundabout',
    area: 'Kikoni',
    campus: 'Makerere University',
    distanceCampusApprox: '3 min walk to Makerere Main Gate',
    status: 'claimed',
    verifiedOwnerId: 'usr_custodian_nana',
    ratingAvg: 4.9,
    ratingCount: 44,
    genderPolicy: 'girls_only',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'shuttle', 'meals'],
    photos: [
      {
        id: 'p17',
        url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80',
        caption: 'Nana Residence Executive Wing',
        isCover: true,
        order: 1
      },
      {
        id: 'p18',
        url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80',
        caption: 'Quiet reading desk and bed space',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_nana_single_sc',
        hostelId: 'hst_nana',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 1500000,
        roomsTotal: 50,
        roomsAvailable: 7,
        updatedAt: '2026-02-06T09:00:00Z',
        updatedBy: 'usr_custodian_nana'
      },
      {
        id: 'rm_nana_double_sc',
        hostelId: 'hst_nana',
        name: 'Double Self-Contained',
        type: 'self_contained_double',
        rentUgx: 1050000,
        roomsTotal: 64,
        roomsAvailable: 12,
        updatedAt: '2026-02-06T09:00:00Z',
        updatedBy: 'usr_custodian_nana'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-06T09:00:00Z',
    createdAt: '2026-01-14T09:00:00Z',
    viewCount: 1180,
    saveCount: 260
  },
  {
    id: 'hst_nakawa_royal',
    name: 'Nakawa Royal Suites',
    normalizedName: 'nakawa royal',
    description: 'Verified custodian-run residence tailored for MUBS students. Clean balconies, standby power backup, dedicated study wing, and transparent room allocation desk.',
    lat: 0.3264,
    lng: 32.6199,
    address: 'Port Bell Road, Nakawa',
    landmark: '200m from MUBS Main Gate',
    area: 'Nakawa',
    campus: 'MUBS',
    distanceCampusApprox: '4 min walk to MUBS Main Gate',
    status: 'claimed',
    verifiedOwnerId: 'usr_custodian_nakawa',
    ratingAvg: 4.7,
    ratingCount: 27,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p19',
        url: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1000&q=80',
        caption: 'Nakawa Royal Suites Room',
        isCover: true,
        order: 1
      },
      {
        id: 'p20',
        url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80',
        caption: 'Shared dining and kitchen lounge',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_nak_single',
        hostelId: 'hst_nakawa_royal',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 1200000,
        roomsTotal: 35,
        roomsAvailable: 6,
        updatedAt: '2026-02-05T14:00:00Z',
        updatedBy: 'usr_custodian_nakawa'
      },
      {
        id: 'rm_nak_double',
        hostelId: 'hst_nakawa_royal',
        name: 'Double Room',
        type: 'double',
        rentUgx: 800000,
        roomsTotal: 48,
        roomsAvailable: 14,
        updatedAt: '2026-02-05T14:00:00Z',
        updatedBy: 'usr_custodian_nakawa'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-05T14:00:00Z',
    createdAt: '2026-01-16T10:30:00Z',
    viewCount: 840,
    saveCount: 175
  },
  {
    id: 'hst_jb',
    name: 'JB Hostel',
    normalizedName: 'jb',
    description: 'Modern and lively student complex in Kikoni. Features self-contained rooms, perimeter security with biometric entry, swimming pool, clean cafeteria, and free scheduled shuttle to Makerere campus.',
    lat: 0.3372,
    lng: 32.5630,
    address: 'Kikoni, Near Caltec Gate',
    landmark: 'Opposite Douglas Villa',
    area: 'Kikoni',
    campus: 'Makerere University',
    distanceCampusApprox: '5 min walk to Makerere Western Gate',
    status: 'claimed',
    approvalStatus: 'approved',
    verifiedOwnerId: 'usr_custodian_jb',
    ratingAvg: 4.7,
    ratingCount: 32,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'meals', 'shuttle', 'gym'],
    photos: [
      {
        id: 'p21',
        url: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80',
        caption: 'JB Hostel Main Courtyard',
        isCover: true,
        order: 1
      },
      {
        id: 'p22',
        url: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1000&q=80',
        caption: 'Modern Self-contained Single Room',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_jb_single_sc',
        hostelId: 'hst_jb',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 1600000,
        roomsTotal: 45,
        roomsAvailable: 6,
        updatedAt: '2026-02-06T11:00:00Z',
        updatedBy: 'usr_custodian_jb'
      },
      {
        id: 'rm_jb_double_sc',
        hostelId: 'hst_jb',
        name: 'Double Self-Contained',
        type: 'self_contained_double',
        rentUgx: 1150000,
        roomsTotal: 70,
        roomsAvailable: 12,
        updatedAt: '2026-02-06T11:00:00Z',
        updatedBy: 'usr_custodian_jb'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-06T11:00:00Z',
    createdAt: '2026-01-18T10:00:00Z',
    viewCount: 1120,
    saveCount: 245
  },
  {
    id: 'hst_akamwesi',
    name: 'Akamwesi Hostel',
    normalizedName: 'akamwesi',
    description: 'Multi-storey premier hostel located in Wandegeya. Offers panoramic views of Kampala, elevator access, fully equipped fitness gym, CCTV surveillance, private balconies, and dedicated quiet study library.',
    lat: 0.3395,
    lng: 32.5680,
    address: 'Wandegeya - Nakulabye Link Road',
    landmark: '500m from Wandegeya Market',
    area: 'Wandegeya',
    campus: 'Makerere University',
    distanceCampusApprox: '6 min walk to Makerere Main Gate',
    status: 'claimed',
    approvalStatus: 'approved',
    verifiedOwnerId: 'usr_custodian_akamwesi',
    ratingAvg: 4.8,
    ratingCount: 41,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup', 'gym', 'meals'],
    photos: [
      {
        id: 'p23',
        url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80',
        caption: 'Akamwesi Complex Facade',
        isCover: true,
        order: 1
      },
      {
        id: 'p24',
        url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
        caption: 'Balcony Single Room with Study Area',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_aka_single_sc',
        hostelId: 'hst_akamwesi',
        name: 'Single Self-Contained with Balcony',
        type: 'self_contained_single',
        rentUgx: 1900000,
        roomsTotal: 55,
        roomsAvailable: 7,
        updatedAt: '2026-02-06T12:00:00Z',
        updatedBy: 'usr_custodian_akamwesi'
      },
      {
        id: 'rm_aka_double_sc',
        hostelId: 'hst_akamwesi',
        name: 'Double Self-Contained',
        type: 'self_contained_double',
        rentUgx: 1300000,
        roomsTotal: 80,
        roomsAvailable: 15,
        updatedAt: '2026-02-06T12:00:00Z',
        updatedBy: 'usr_custodian_akamwesi'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-06T12:00:00Z',
    createdAt: '2026-01-19T11:00:00Z',
    viewCount: 1350,
    saveCount: 290
  },
  {
    id: 'hst_valley_courts',
    name: 'Valley Courts Hostel',
    normalizedName: 'valley courts',
    description: 'Top-rated student residence situated right beside MUBS Small Gate in Nakawa. Fast fiber WiFi, continuous water pressure, standby solar & generator power, and spacious self-contained rooms.',
    lat: 0.3280,
    lng: 32.6210,
    address: 'Kataza Close, Nakawa',
    landmark: 'Near MUBS Small Gate',
    area: 'Nakawa',
    campus: 'MUBS',
    distanceCampusApprox: '2 min walk to MUBS Small Gate',
    status: 'claimed',
    approvalStatus: 'approved',
    verifiedOwnerId: 'usr_custodian_valley',
    ratingAvg: 4.7,
    ratingCount: 35,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p25',
        url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
        caption: 'Valley Courts Residence Frontage',
        isCover: true,
        order: 1
      },
      {
        id: 'p26',
        url: 'https://images.unsplash.com/photo-1540518614846-7ede433c4ef3?auto=format&fit=crop&w=1000&q=80',
        caption: 'Spacious Single Suite',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_val_single_sc',
        hostelId: 'hst_valley_courts',
        name: 'Single Self-Contained Room',
        type: 'self_contained_single',
        rentUgx: 1350000,
        roomsTotal: 40,
        roomsAvailable: 5,
        updatedAt: '2026-02-06T10:00:00Z',
        updatedBy: 'usr_custodian_valley'
      },
      {
        id: 'rm_val_double_sc',
        hostelId: 'hst_valley_courts',
        name: 'Double Self-Contained Room',
        type: 'self_contained_double',
        rentUgx: 900000,
        roomsTotal: 60,
        roomsAvailable: 11,
        updatedAt: '2026-02-06T10:00:00Z',
        updatedBy: 'usr_custodian_valley'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-06T10:00:00Z',
    createdAt: '2026-01-20T12:00:00Z',
    viewCount: 960,
    saveCount: 210
  },
  {
    id: 'hst_bavarian',
    name: 'Bavarian Hostel',
    normalizedName: 'bavarian',
    description: 'Spacious, highly secure student accommodation in Banda catering to Kyambogo University students. Ample security guards, clean running water reservoirs, study lounges, and motorbike parking.',
    lat: 0.3525,
    lng: 32.6340,
    address: 'Banda Zone 1, Kyambogo',
    landmark: 'Near Kyambogo Main Sports Ground',
    area: 'Banda',
    campus: 'Kyambogo University',
    distanceCampusApprox: '5 min walk to Kyambogo East Gate',
    status: 'unclaimed',
    approvalStatus: 'approved',
    ratingAvg: 4.4,
    ratingCount: 16,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p27',
        url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
        caption: 'Bavarian Compound & Gate',
        isCover: true,
        order: 1
      },
      {
        id: 'p28',
        url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
        caption: 'Bavarian Single Room',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_bav_single',
        hostelId: 'hst_bavarian',
        name: 'Single Room',
        type: 'single',
        rentUgx: 850000,
        roomsTotal: 30,
        roomsAvailable: 4,
        updatedAt: '2026-02-04T13:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_bav_double',
        hostelId: 'hst_bavarian',
        name: 'Double Room',
        type: 'double',
        rentUgx: 620000,
        roomsTotal: 45,
        roomsAvailable: 8,
        updatedAt: '2026-02-04T13:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-04T13:00:00Z',
    createdAt: '2026-01-21T14:00:00Z',
    viewCount: 470,
    saveCount: 82
  },
  {
    id: 'hst_st_michael',
    name: 'St. Michael Hostel',
    normalizedName: 'st michael',
    description: 'Cozy, gated student hostel located in Kansanga, just 300 meters from KIU main gate. Features secure fencing, water tanks, fast WiFi, and serene reading environment.',
    lat: 0.2910,
    lng: 32.6050,
    address: 'Kansanga, Nabutiti Lane',
    landmark: 'Behind KIU Main Library',
    area: 'Kansanga',
    campus: 'KIU',
    distanceCampusApprox: '3 min walk to KIU Main Gate',
    status: 'unclaimed',
    approvalStatus: 'approved',
    ratingAvg: 4.3,
    ratingCount: 12,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi'],
    photos: [
      {
        id: 'p29',
        url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1000&q=80',
        caption: 'St. Michael Compound Exterior',
        isCover: true,
        order: 1
      },
      {
        id: 'p30',
        url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80',
        caption: 'Single Room with Study Table',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_stm_single',
        hostelId: 'hst_st_michael',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 900000,
        roomsTotal: 25,
        roomsAvailable: 5,
        updatedAt: '2026-02-03T15:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_stm_double',
        hostelId: 'hst_st_michael',
        name: 'Double Room',
        type: 'double',
        rentUgx: 680000,
        roomsTotal: 35,
        roomsAvailable: 9,
        updatedAt: '2026-02-03T15:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-03T15:00:00Z',
    createdAt: '2026-01-23T11:00:00Z',
    viewCount: 390,
    saveCount: 65
  },
  {
    id: 'hst_prestige',
    name: 'Prestige Hostel Mukono',
    normalizedName: 'prestige mukono',
    description: 'Tranquil and secure student hostel in Mukono for UCU students. Lush compound, private balconies, DSTV student recreation lounge, reliable backup water, and 24/7 security patrol.',
    lat: 0.3560,
    lng: 32.7445,
    address: 'Bishop Tucker Road, Mukono',
    landmark: '400m from UCU Main Administration Block',
    area: 'Kauga',
    campus: 'Uganda Christian University',
    distanceCampusApprox: '4 min walk to UCU Main Gate',
    status: 'unclaimed',
    approvalStatus: 'approved',
    ratingAvg: 4.6,
    ratingCount: 22,
    genderPolicy: 'mixed',
    amenities: ['water', 'security', 'wifi', 'power_backup'],
    photos: [
      {
        id: 'p31',
        url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
        caption: 'Prestige Hostel Garden View',
        isCover: true,
        order: 1
      },
      {
        id: 'p32',
        url: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
        caption: 'Well-lit Executive Single Room',
        isCover: false,
        order: 2
      }
    ],
    rooms: [
      {
        id: 'rm_pres_single',
        hostelId: 'hst_prestige',
        name: 'Single Self-Contained',
        type: 'self_contained_single',
        rentUgx: 1000000,
        roomsTotal: 28,
        roomsAvailable: 4,
        updatedAt: '2026-02-05T09:00:00Z',
        updatedBy: 'system'
      },
      {
        id: 'rm_pres_double',
        hostelId: 'hst_prestige',
        name: 'Double Self-Contained',
        type: 'self_contained_double',
        rentUgx: 720000,
        roomsTotal: 40,
        roomsAvailable: 10,
        updatedAt: '2026-02-05T09:00:00Z',
        updatedBy: 'system'
      }
    ],
    lastAvailabilityConfirmedAt: '2026-02-05T09:00:00Z',
    createdAt: '2026-01-25T14:00:00Z',
    viewCount: 510,
    saveCount: 110
  }
];

export const INITIAL_OFFERS: Offer[] = [
  // Olympia Custodian
  {
    id: 'off_oly_custodian',
    hostelId: 'hst_olympia',
    userId: 'usr_custodian_olympia',
    userName: 'Patrick Mukasa (Hostel Custodian)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0, // No access fee for custodians!
    contactPhone: '+256772111222',
    whatsapp: '+256772111222',
    status: 'active',
    notes: 'Direct Custodian office. Call during 8am - 6pm for physical room viewing.',
    createdAt: '2026-01-10T10:00:00Z',
    responseRatePct: 98
  },
  // Douglas Villa Custodian
  {
    id: 'off_doug_custodian',
    hostelId: 'hst_douglas',
    userId: 'usr_custodian_douglas',
    userName: 'Grace Namubiru (Warden)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256701333444',
    whatsapp: '+256701333444',
    status: 'active',
    notes: 'Management desk open Mon - Sat.',
    createdAt: '2026-01-12T11:30:00Z',
    responseRatePct: 95
  },
  // Nana Executive Custodian
  {
    id: 'off_nana_custodian',
    hostelId: 'hst_nana',
    userId: 'usr_custodian_nana',
    userName: 'Sarah Kiconco (Head Warden)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256774222555',
    whatsapp: '+256774222555',
    status: 'active',
    notes: 'Direct custodian office at Nana Executive Residence gate.',
    createdAt: '2026-01-14T09:00:00Z',
    responseRatePct: 99
  },
  // Nakawa Royal Suites Custodian
  {
    id: 'off_nakawa_custodian',
    hostelId: 'hst_nakawa_royal',
    userId: 'usr_custodian_nakawa',
    userName: 'David Ssewanyana (Custodian)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256702888333',
    whatsapp: '+256702888333',
    status: 'active',
    notes: 'Direct hostel administration office. Zero broker fees.',
    createdAt: '2026-01-16T10:30:00Z',
    responseRatePct: 96
  },
  // Dream World Broker Brian (Unauthorised / Independent)
  {
    id: 'off_dw_broker_brian',
    hostelId: 'hst_dreamworld',
    userId: 'usr_broker_brian',
    userName: 'Brian Kigozi (Independent Broker)',
    userRole: 'broker',
    isVerified: true,
    isAuthorised: false,
    accessFeeUgx: 15000,
    contactPhone: '+256755888999',
    whatsapp: '+256755888999',
    status: 'active',
    notes: 'Can guide you to available rooms and introduce to caretaker.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    residentType: 'communal',
    createdAt: '2026-01-18T14:30:00Z',
    responseRatePct: 88
  },
  // JB Hostel Custodian
  {
    id: 'off_jb_custodian',
    hostelId: 'hst_jb',
    userId: 'usr_custodian_jb',
    userName: 'John Baptist Mugalu (JB Warden)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256772999111',
    whatsapp: '+256772999111',
    status: 'active',
    notes: 'Direct JB Custodian desk open daily 8am - 6pm.',
    createdAt: '2026-01-18T10:00:00Z',
    responseRatePct: 97
  },
  // Akamwesi Custodian
  {
    id: 'off_aka_custodian',
    hostelId: 'hst_akamwesi',
    userId: 'usr_custodian_akamwesi',
    userName: 'Ronald Tumwine (Chief Warden)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256703444555',
    whatsapp: '+256703444555',
    status: 'active',
    notes: 'Akamwesi administration desk at reception.',
    createdAt: '2026-01-19T11:00:00Z',
    responseRatePct: 96
  },
  // Valley Courts Custodian
  {
    id: 'off_val_custodian',
    hostelId: 'hst_valley_courts',
    userId: 'usr_custodian_valley',
    userName: 'Esther Nabukenya (Custodian)',
    userRole: 'custodian',
    isVerified: true,
    isAuthorised: true,
    accessFeeUgx: 0,
    contactPhone: '+256782666777',
    whatsapp: '+256782666777',
    status: 'active',
    notes: 'Valley Courts office beside MUBS small gate.',
    createdAt: '2026-01-20T12:00:00Z',
    responseRatePct: 98
  }
];

export const INITIAL_LEADS: Lead[] = [
  {
    id: 'ld_1',
    studentId: 'usr_student_mary',
    studentName: 'Mary Atuhaire',
    studentPhone: '+256788555666',
    hostelId: 'hst_olympia',
    offerId: 'off_oly_custodian',
    type: 'whatsapp',
    timestamp: '2026-02-06T14:22:10Z'
  },
  {
    id: 'ld_2',
    studentId: 'usr_student_mary',
    studentName: 'Mary Atuhaire',
    studentPhone: '+256788555666',
    hostelId: 'hst_olympia',
    offerId: 'off_oly_broker_brian',
    type: 'contact_tap',
    timestamp: '2026-02-06T14:20:00Z'
  },
  {
    id: 'ld_3',
    studentId: 'usr_student_mary',
    studentName: 'Mary Atuhaire',
    studentPhone: '+256788555666',
    hostelId: 'hst_douglas',
    type: 'save',
    timestamp: '2026-02-05T18:10:00Z'
  }
];

export const INITIAL_SUBSCRIPTIONS: UserSubscription[] = [
  {
    id: 'sub_cust_olympia',
    userId: 'usr_custodian_olympia',
    planId: 'plan_custodian_standard',
    status: 'active',
    isTrial: false,
    startDate: '2026-01-10T10:00:00Z',
    endDate: '2026-05-10T10:00:00Z',
    activeHostelIds: ['hst_olympia']
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    hostelId: 'hst_olympia',
    studentId: 'usr_student_mary',
    studentName: 'Mary Atuhaire',
    rating: 5,
    text: 'Best hostel in Kikoni by far! Generator kicks in immediately power goes off, and the WiFi is fast enough for zoom classes and exams.',
    status: 'approved',
    sellerReply: 'Thank you Mary! We always strive to keep power and internet uninterrupted for our students.',
    createdAt: '2026-02-07T11:00:00Z'
  }
];

export const INITIAL_REPORTS: Report[] = [
  {
    id: 'rep_1',
    reporterId: 'usr_student_mary',
    reporterPhone: '+256788555666',
    targetType: 'offer',
    targetId: 'off_dw_broker_brian',
    targetName: 'Brian Kigozi on Dream World',
    reason: 'wrong_price',
    details: 'Broker said single room was 1.2M but listed as 1.3M on the app.',
    status: 'pending',
    createdAt: '2026-02-08T09:30:00Z'
  }
];

// Shared singleton across Next.js route module instances in dev/SSR
const globalForDb = globalThis as typeof globalThis & { __hostelConnectDb?: AppDatabase };

export function getDatabase(): AppDatabase {
  if (!globalForDb.__hostelConnectDb) {
    globalForDb.__hostelConnectDb = {
      users: [...INITIAL_USERS],
      hostels: [...INITIAL_HOSTELS],
      offers: [...INITIAL_OFFERS],
      leads: [...INITIAL_LEADS],
      plans: [...INITIAL_PLANS],
      subscriptions: [...INITIAL_SUBSCRIPTIONS],
      payments: [],
      reviews: [...INITIAL_REVIEWS],
      reports: [...INITIAL_REPORTS],
      auditLogs: []
    };
  }
  return globalForDb.__hostelConnectDb;
}
