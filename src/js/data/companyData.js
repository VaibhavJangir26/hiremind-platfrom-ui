export const SERVICE_OFFERINGS = [
    {
        key: 'Java + Flutter Full-Stack',
        badge: 'End-to-End Delivery',
        title: 'Java + Flutter Product Pods',
        summary: 'One unified engineering team shipping your Spring Boot microservices and Flutter mobile client together under shared contracts and release discipline.',
        deliverables: [
            'Spring Boot 3 REST APIs & PostgreSQL schema design',
            'Cross-platform Flutter iOS, Android & Web UI',
            'JWT security, Redis caching, and CI/CD pipelines'
        ]
    },
    {
        key: 'Java Backend Engineering',
        badge: 'Backend Core',
        title: 'Java & Spring Boot Systems',
        summary: 'High-throughput transaction engines, financial ledgers, event-driven workers, and maintainable Liquibase database migrations built for reliability.',
        deliverables: [
            'Clean modular Java 21 architecture',
            'Query optimization, Redis caching & observability',
            'Role-based access control & audit trails'
        ]
    },
    {
        key: 'Flutter Cross-Platform App',
        badge: 'Mobile & Web',
        title: 'Production Flutter Applications',
        summary: 'Responsive 60fps mobile apps engineered with clean state management, offline synchronization, real-time notifications, and native hardware integration.',
        deliverables: [
            'Riverpod / Bloc predictable state architecture',
            'Pixel-accurate responsive layouts across devices',
            'App Store & Play Store release automation'
        ]
    },
    {
        key: 'RAG & AI Chat Assistant',
        badge: 'AI Systems',
        title: 'Custom RAG & AI Co-Pilots',
        summary: 'Grounded enterprise search and domain assistants combining pgvector semantic retrieval, lexical ranking, and LLM structured evaluation without hallucinations.',
        deliverables: [
            'Hybrid RRF vector + keyword retrieval pipelines',
            'Redis session memory & citation-backed answers',
            'Automated screening, scoring & document parsing'
        ]
    }
];

export const FLAGSHIP_BUILDS = [
    {
        id: 'apexbank',
        name: 'ApexBank',
        category: 'Fintech Core Banking',
        stack: 'Java 21 • Spring Boot • PostgreSQL • Redis',
        summary: 'Real-world banking platform built around strict double-entry ledgers, idempotent transfers, multi-session JWT controls, and tamper-evident audit logs.',
        highlights: [
            'ACID double-entry ledger architecture',
            'OTP verification & multi-device session revocation',
            'Liquibase schema safety for zero-downtime upgrades'
        ]
    },
    {
        id: 'bookforge',
        name: 'BookForge',
        category: 'Venue & Turf Marketplace',
        stack: 'Flutter • Java Microservices • Real-Time Locking',
        summary: 'Online booking engine for party halls, event spaces, and gaming turfs with conflict-free slot reservations, pricing rules, and instant confirmation.',
        highlights: [
            'Party halls, event venues & turf slot calendars',
            'Concurrency-safe reservation locking',
            'Unified Flutter host & customer apps'
        ]
    },
    {
        id: 'nutrivision',
        name: 'NutriVision-AI',
        category: 'HealthTech AI Vision',
        stack: 'Flutter • Multimodal AI • Java Backend',
        summary: 'AI-powered nutrition and calorie tracking application that identifies meals visually, computes macro breakdowns, and tracks daily goals effortlessly.',
        highlights: [
            'Automated meal & calorie estimation',
            'Daily protein, carb & macro trend analytics',
            'Fast Flutter capture-to-log mobile experience'
        ]
    },
    {
        id: 'rag-assistant',
        name: 'Bluewave Enterprise RAG',
        category: 'Grounded AI Assistants',
        stack: 'Spring AI • pgvector • Hybrid RRF • Gemini',
        summary: 'Production retrieval-augmented chat co-pilots and ATS scoring engines indexing internal resumes and manuals with strict ownership scoping.',
        highlights: [
            'Hybrid vector + full-text RRF retrieval',
            'Structured gap-analysis & candidate ranking',
            '24-hour Redis conversation memory'
        ]
    }
];

export const ENGINEERING_PRINCIPLES = [
    {
        title: 'Correctness Before Cleverness',
        detail: 'We prioritize clear domain models, transactional safety, and predictable error handling over unnecessary abstractions.'
    },
    {
        title: 'Shared Backend & Mobile Contracts',
        detail: 'Every API DTO, validation rule, and status transition is agreed upon early so Java and Flutter teams ship without rework.'
    },
    {
        title: 'Maintainable Production Code',
        detail: 'Readable schemas, versioned Liquibase migrations, clean CSS/JS modules, and zero hidden side effects.'
    },
    {
        title: 'Grounded, Verifiable AI',
        detail: 'When building RAG or ATS scoring, outputs stay tethered to real database documents and explicit evaluation criteria.'
    }
];
