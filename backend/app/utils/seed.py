import asyncio
from datetime import datetime, timezone, date, timedelta
from sqlalchemy.future import select
from app.core.database import AsyncSessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models.user import Role, Department, AcademicYear, User, StudentProfile, TeacherProfile
from app.models.proposal import ProjectProposal, ProposalReview, ProposalHistory
from app.models.project import Project, ProjectGroup, ProjectMember, ProjectEvent, ProjectRisk
from app.models.task import Milestone, Task, TaskComment
from app.models.update import WeeklyUpdate, WeeklyUpdateComment
from app.models.document import Document, DocumentChunk
from app.models.communication import Conversation, ConversationMember, Message, Notification, Meeting, MeetingParticipant, MeetingNote, ActionItem
from app.models.ai import AIInsight

async def seed_database():
    print("[Seed] Initializing database tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        # Check if already seeded
        res = await session.execute(select(Role))
        if res.scalars().first():
            print("[Seed] Database already seeded. Skipping.")
            return

        print("[Seed] Creating Roles...")
        roles = {
            "ADMIN": Role(name="ADMIN", description="System Administrator"),
            "TEACHER": Role(name="TEACHER", description="Academic Faculty & Supervisor"),
            "STUDENT": Role(name="STUDENT", description="Enrolled Student")
        }
        for r in roles.values():
            session.add(r)
        await session.flush()

        print("[Seed] Creating Departments & Academic Years...")
        depts = [
            Department(name="Computer Science & Engineering", code="CSE"),
            Department(name="Artificial Intelligence & Data Science", code="AIDS"),
            Department(name="Software Engineering", code="SE"),
            Department(name="Information Security & Cyber Defense", code="ISCD")
        ]
        for d in depts:
            session.add(d)

        acad_years = [
            AcademicYear(year_name="2025-2026", is_active=True),
            AcademicYear(year_name="2024-2025", is_active=False)
        ]
        for ay in acad_years:
            session.add(ay)
        await session.flush()

        print("[Seed] Creating Admin Account...")
        admin_user = User(
            email="admin@uniproject.edu",
            password_hash=get_password_hash("AdminPass123!"),
            full_name="Dr. Eleanor Vance (Dean)",
            role_id=roles["ADMIN"].id,
            is_active=True
        )
        session.add(admin_user)

        print("[Seed] Creating 5 Faculty Teachers...")
        teachers = []
        teacher_names = [
            ("Dr. Alan Smith", "teacher.smith@uniproject.edu", "Professor & Dept Chair", "FAC-001"),
            ("Dr. Brenda Jones", "teacher.jones@uniproject.edu", "Associate Professor (AI)", "FAC-002"),
            ("Dr. Carlos Garcia", "teacher.garcia@uniproject.edu", "Assistant Professor (Systems)", "FAC-003"),
            ("Dr. Diane Miller", "teacher.miller@uniproject.edu", "Associate Professor (Security)", "FAC-004"),
            ("Dr. Eric Zhao", "teacher.zhao@uniproject.edu", "Professor (Software Eng)", "FAC-005")
        ]
        for name, email, desig, fac_num in teacher_names:
            u = User(
                email=email,
                password_hash=get_password_hash("TeacherPass123!"),
                full_name=name,
                role_id=roles["TEACHER"].id,
                is_active=True
            )
            session.add(u)
            await session.flush()
            tp = TeacherProfile(
                user_id=u.id,
                faculty_id_number=fac_num,
                department_id=depts[0].id,
                designation=desig,
                max_supervision_capacity=10
            )
            session.add(tp)
            teachers.append(u)

        print("[Seed] Creating 30 Students...")
        students = []
        for i in range(1, 31):
            first_name = ["Alice", "Bob", "Charlie", "David", "Emma", "Frank", "Grace", "Henry", "Isabella", "Jack"][i % 10]
            surname = ["Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Clark", "Lewis", "Robinson"][(i * 3) % 10]
            full_name = f"{first_name} {surname} ({i})"
            email = f"student.{first_name.lower()}.{i}@uniproject.edu" if i > 2 else (
                "student.alice@uniproject.edu" if i == 1 else "student.bob@uniproject.edu"
            )
            u = User(
                email=email,
                password_hash=get_password_hash("StudentPass123!"),
                full_name=full_name,
                role_id=roles["STUDENT"].id,
                is_active=True
            )
            session.add(u)
            await session.flush()
            sp = StudentProfile(
                user_id=u.id,
                student_id_number=f"STU-2026-{1000 + i}",
                department_id=depts[i % len(depts)].id,
                academic_year_id=acad_years[0].id,
                enrollment_year=2026
            )
            session.add(sp)
            students.append(u)

        await session.flush()

        print("[Seed] Creating 10 Project Proposals...")
        proposals_data = [
            ("AI Medical Diagnosis Support Engine", "Deep learning model utilizing CNNs and transformers for automated radiographic triage.", "In modern hospitals, triage radiologists experience severe cognitive backlog.", "A multi-modal vision-language architecture trained on DICOM imaging.", ["Build PyTorch classifier", "Develop FHIR interoperability gateway", "Clinical user testing"], ["PyTorch", "FastAPI", "React", "PostgreSQL"], "Diagnostic precision model achieving >94% F1-score on pulmonary nodules.", teachers[0].id, "APPROVED"),
            ("Autonomous Micro-Grid Power Balancer", "Edge computing IoT mesh controlling distributed renewable photovoltaic storage.", "Grid instability caused by erratic micro-generation peak loads.", "Decentralized consensus algorithm executing dynamic load shedding.", ["Simulate grid topology", "Build ESP32 edge sensor firmwares", "Dashboard telemetry"], ["C++", "Python", "MQTT", "TimescaleDB"], "18% reduction in grid storage degradation and automated balancing.", teachers[1].id, "APPROVED"),
            ("Zero-Knowledge Academic Credential Ledger", "Verifiable zk-SNARK credential authentication without exposing student PII.", "Transcript forgery and slow international verification workflows.", "Decentralized cryptographic credential issuance complying with W3C DID.", ["Construct circuit constraints", "Implement smart contract issuer", "Verifier portal"], ["Circom", "Solidity", "TypeScript", "Next.js"], "Cryptographic instant verification of degree transcripts with zero PII disclosure.", teachers[3].id, "APPROVED"),
            ("Adaptive Pedagogical Tutor for Neurodivergent Learners", "Reinforcement learning engine adjusting pacing and multimodal sensory feeds for ADHD learners.", "Standard LMS platforms lack sensory accommodation for divergent learning styles.", "Real-time attention and comprehension feedback via contextual bandit policies.", ["Implement adaptive pacing algorithm", "React interactive quiz interface", "User study"], ["React", "FastAPI", "scikit-learn", "TailwindCSS"], "Statistically significant retention improvement in focus study groups.", teachers[4].id, "APPROVED"),
            ("High-Throughput Distributed Graph Query Optimizer", "Sub-millisecond query evaluation on trillion-edge social graph topologies.", "Relational join bottlenecks on graph traversal queries.", "Vectorized memory-mapped adjacency index with lock-free graph processing.", ["Benchmarking memory layouts", "Distributed partitioner", "Query compiler"], ["Rust", "Python", "gRPC", "RocksDB"], "5x latency reduction over conventional Neo4j graph deployments.", teachers[2].id, "APPROVED"),
            ("Urban Traffic Optimization using Computer Vision", "Real-time intersection analysis from public municipal cameras.", "Traffic congestion in metropolitan centers causing carbon emissions.", "Edge YOLOv8 camera analytics feeding dynamic traffic light cycle controllers.", ["YOLOv8 fine-tuning", "Simulation via SUMO", "Live control API"], ["Python", "OpenCV", "FastAPI"], "Validated 12% commute time reduction in simulation.", teachers[0].id, "SUBMITTED"),
            ("Privacy-Preserving Federated Healthcare Analytics", "Train medical models across hospitals without transferring patient records.", "Healthcare data privacy laws prevent central data aggregation.", "Federated averaging with differential privacy noise injection.", ["Federated client prototype", "Aggregator server", "Differential privacy auditing"], ["PySyft", "PyTorch", "Docker"], "Trained model matching 98% accuracy of centralized model.", teachers[1].id, "SUBMITTED"),
            ("Blockchain-Based University Carbon Footprint Tracker", "Automated carbon offset accounting for campus facilities.", "Campus sustainability goals lack transparent auditable metrics.", "Smart contracts logging utility meter telemetry and verifiable carbon offsets.", ["Smart contract design", "IoT meter simulator", "Mobile student app"], ["Solidity", "React Native", "Node.js"], "Real-time carbon disclosure dashboard for university facilities.", teachers[3].id, "UNDER_REVIEW"),
            ("Automated Software Vulnerability Patch Synthesis", "LLM-assisted code repair for common CWE security vulnerabilities.", "Zero-day vulnerability backlogs overwhelm security response teams.", "RAG-guided code patch generator with automated unit test verification.", ["Vulnerability dataset collection", "Prompt pipeline", "Sandboxed evaluation"], ["Python", "FastAPI", "Docker"], "Automated test-passing patch generation on 60% of benchmark CWEs.", teachers[4].id, "REVISION_REQUESTED"),
            ("Low-Cost Drone Swarm for Agricultural Crop Health", "Multispectral aerial inspection of crop fields using sub-$100 UAVs.", "Commercial agricultural imaging equipment is cost-prohibitive for smallholder farms.", "Cooperative autonomous UAV formation with NDVI vegetation index processing.", ["Swarm routing protocol", "NDVI sensor integration", "Web map dashboard"], ["Python", "ROS2", "React", "Mapbox"], "High-resolution NDVI orthomosaic maps at 1/10th market cost.", teachers[2].id, "DRAFT")
        ]

        proposals = []
        for idx, pdata in enumerate(proposals_data):
            title, abstract, prob, sol, objs, techs, outcome, teach_id, status = pdata
            student = students[idx]
            prop = ProjectProposal(
                student_id=student.id,
                title=title,
                abstract=abstract,
                problem_statement=prob,
                proposed_solution=sol,
                objectives=objs,
                technologies=techs,
                expected_outcome=outcome,
                innovation="High potential academic and practical application.",
                estimated_duration="6 Months",
                category="Computer Science",
                department_id=depts[0].id,
                preferred_teacher_id=teach_id,
                status=status
            )
            session.add(prop)
            await session.flush()

            # Add History
            session.add(ProposalHistory(
                proposal_id=prop.id,
                actor_id=student.id,
                action="PROPOSAL_CREATED",
                previous_status=None,
                new_status="DRAFT"
            ))
            if status != "DRAFT":
                session.add(ProposalHistory(
                    proposal_id=prop.id,
                    actor_id=student.id,
                    action="PROPOSAL_SUBMITTED",
                    previous_status="DRAFT",
                    new_status="SUBMITTED"
                ))
            if status == "APPROVED":
                session.add(ProposalReview(
                    proposal_id=prop.id,
                    reviewer_id=teach_id,
                    decision="APPROVED",
                    comments="Excellent theoretical formulation and realistic timeline. Approved for Phase 1 execution."
                ))
                session.add(ProposalHistory(
                    proposal_id=prop.id,
                    actor_id=teach_id,
                    action="PROPOSAL_APPROVED",
                    previous_status="SUBMITTED",
                    new_status="APPROVED"
                ))
            elif status == "REVISION_REQUESTED":
                session.add(ProposalReview(
                    proposal_id=prop.id,
                    reviewer_id=teach_id,
                    decision="REVISION_REQUESTED",
                    comments="Please clarify your sandboxing security guarantees and provide 3 additional evaluation benchmarks."
                ))

            proposals.append(prop)

        await session.flush()

        print("[Seed] Instantiating 5 Approved Projects with Groups and Teams...")
        projects = []
        for i in range(5):
            prop = proposals[i]
            lead_student = students[i]
            teacher = teachers[i]

            project = Project(
                proposal_id=prop.id,
                title=prop.title,
                description=prop.proposed_solution,
                department_id=depts[0].id,
                academic_year_id=acad_years[0].id,
                teacher_id=teacher.id,
                status="ACTIVE",
                health_score=92.5
            )
            session.add(project)
            await session.flush()
            projects.append(project)

            # Group
            group = ProjectGroup(
                project_id=project.id,
                name=f"{prop.title} Research Team",
                leader_id=lead_student.id
            )
            session.add(group)

            # Members
            session.add(ProjectMember(project_id=project.id, user_id=lead_student.id, role="LEADER"))
            session.add(ProjectMember(project_id=project.id, user_id=teacher.id, role="SUPERVISOR"))
            # Add secondary team member
            teammate = students[5 + i]
            session.add(ProjectMember(project_id=project.id, user_id=teammate.id, role="MEMBER"))

            # Project Event
            session.add(ProjectEvent(
                project_id=project.id,
                actor_id=teacher.id,
                event_type="PROJECT_CREATED",
                description=f"Project instantiated upon proposal approval by {teacher.full_name}."
            ))

            # Conversation
            conv = Conversation(
                project_id=project.id,
                type="PROJECT",
                title=f"General - {project.title}"
            )
            session.add(conv)
            await session.flush()

            session.add(ConversationMember(conversation_id=conv.id, user_id=lead_student.id))
            session.add(ConversationMember(conversation_id=conv.id, user_id=teacher.id))
            session.add(ConversationMember(conversation_id=conv.id, user_id=teammate.id))

            # Sample Messages
            session.add(Message(
                conversation_id=conv.id,
                sender_id=teacher.id,
                content=f"Welcome team! Let's schedule our bi-weekly progress review every Tuesday. Please draft your initial system architecture."
            ))
            session.add(Message(
                conversation_id=conv.id,
                sender_id=lead_student.id,
                content=f"Thank you Professor {teacher.full_name}! We have outlined the milestone schedule and uploaded our requirements document."
            ))

            # Milestones
            m1 = Milestone(
                project_id=project.id,
                title="Phase 1: Architecture & Requirements Specification",
                description="Finalize system architecture diagrams, data pipelines, and threat models.",
                planned_date=date.today() - timedelta(days=10),
                actual_completion_date=date.today() - timedelta(days=8),
                status="COMPLETED",
                progress=100.0
            )
            m2 = Milestone(
                project_id=project.id,
                title="Phase 2: Core Algorithm Prototype & Benchmark Setup",
                description="Implement baseline models, evaluation harness, and test dataset loaders.",
                planned_date=date.today() + timedelta(days=20),
                status="IN_PROGRESS",
                progress=60.0
            )
            m3 = Milestone(
                project_id=project.id,
                title="Phase 3: Integration, Full-Stack Evaluation & Final Report",
                description="End-to-end integration, performance profiling, and defense presentation preparation.",
                planned_date=date.today() + timedelta(days=60),
                status="PENDING",
                progress=0.0
            )
            session.add(m1)
            session.add(m2)
            session.add(m3)
            await session.flush()

            # Tasks
            t1 = Task(
                project_id=project.id,
                milestone_id=m1.id,
                title="Draft Technical Requirements Document",
                description="Specify functional inputs, throughput requirements, and hardware constraints.",
                creator_id=lead_student.id,
                assigned_user_id=lead_student.id,
                priority="HIGH",
                status="COMPLETED",
                start_date=date.today() - timedelta(days=20),
                due_date=date.today() - timedelta(days=12),
                completion_date=date.today() - timedelta(days=12),
                estimated_hours=15.0,
                actual_hours=14.0
            )
            t2 = Task(
                project_id=project.id,
                milestone_id=m2.id,
                title="Implement Baseline Model Pipeline",
                description="Write data preprocessing script and baseline validation harness.",
                creator_id=lead_student.id,
                assigned_user_id=teammate.id,
                priority="CRITICAL",
                status="IN_PROGRESS",
                start_date=date.today() - timedelta(days=5),
                due_date=date.today() + timedelta(days=10),
                estimated_hours=30.0,
                actual_hours=18.0
            )
            t3 = Task(
                project_id=project.id,
                milestone_id=m2.id,
                title="API Gateway Integration & Unit Tests",
                description="Setup FastAPI endpoints and automated schema validation tests.",
                creator_id=lead_student.id,
                assigned_user_id=lead_student.id,
                priority="MEDIUM",
                status="TODO",
                start_date=date.today(),
                due_date=date.today() + timedelta(days=15),
                estimated_hours=20.0,
                actual_hours=0.0
            )
            session.add(t1)
            session.add(t2)
            session.add(t3)
            await session.flush()

            # Comments on Task
            session.add(TaskComment(
                task_id=t2.id,
                user_id=teammate.id,
                content="Baseline validation loss is converging at 0.18 after 50 epochs on benchmark dataset."
            ))

            # Weekly Update
            wu1 = WeeklyUpdate(
                project_id=project.id,
                submitted_by_id=lead_student.id,
                week_number=1,
                completed_work="Finished requirements document, set up git monorepo, drafted database schema.",
                current_work="Constructing baseline data pipeline and benchmark dataset partition.",
                problems="Slight delay acquiring GPU server access from department IT.",
                blockers="None currently; IT provisioned access yesterday.",
                next_week_plan="Complete baseline benchmark and begin model architecture refinement.",
                evidence="Git commit hash abc1234; uploaded architecture.pdf to Documents.",
                status="APPROVED"
            )
            session.add(wu1)
            await session.flush()

            session.add(WeeklyUpdateComment(
                weekly_update_id=wu1.id,
                user_id=teacher.id,
                comment="Solid start team. Keep an eye on GPU memory consumption during batch training."
            ))

            # Documents & Chunks
            doc = Document(
                project_id=project.id,
                uploaded_by_id=lead_student.id,
                title=f"System Architecture & Requirements Specification - {project.title}",
                folder="Requirements",
                file_name="requirements_v1.txt",
                file_size=14200,
                mime_type="text/plain",
                storage_path="storage_uploads/demo_requirements.txt",
                version=1,
                is_latest=True
            )
            session.add(doc)
            await session.flush()

            doc_text = (
                f"Requirements specification for {project.title}. "
                f"The core objective is {prop.expected_outcome}. "
                f"Key technologies utilized include: {', '.join(prop.technologies)}. "
                f"Deliverables include full test coverage, latency under 50ms, and automated CI/CD pipeline."
            )
            session.add(DocumentChunk(
                document_id=doc.id,
                project_id=project.id,
                chunk_index=0,
                content=doc_text,
                token_count=len(doc_text.split())
            ))

            # Meeting
            meeting = Meeting(
                project_id=project.id,
                organizer_id=teacher.id,
                title="Bi-Weekly Milestone Review",
                date=date.today() + timedelta(days=4),
                start_time="14:00",
                end_time="15:00",
                location="Faculty Hall Room 402 / Zoom Link",
                agenda="Review baseline evaluation results and approve sprint 2 deliverables.",
                status="SCHEDULED"
            )
            session.add(meeting)
            await session.flush()

            session.add(MeetingParticipant(meeting_id=meeting.id, user_id=lead_student.id, attended=False))
            session.add(MeetingParticipant(meeting_id=meeting.id, user_id=teacher.id, attended=False))
            session.add(MeetingParticipant(meeting_id=meeting.id, user_id=teammate.id, attended=False))

            session.add(ActionItem(
                meeting_id=meeting.id,
                description="Prepare 5-slide deck summarizing model loss curves.",
                assigned_to_id=lead_student.id,
                due_date=date.today() + timedelta(days=3),
                is_completed=False
            ))

            # Persistent Notification
            session.add(Notification(
                user_id=lead_student.id,
                project_id=project.id,
                title="Milestone Review Scheduled",
                message=f"Professor {teacher.full_name} scheduled a milestone review for {meeting.date} at {meeting.start_time}.",
                type="MEETING_SCHEDULED",
                link=f"/projects/{project.id}/meetings"
            ))

            # AI Insight
            session.add(AIInsight(
                project_id=project.id,
                category="PROGRESS_EXCELLENT",
                summary="Sprint cadence is high. Phase 1 completed on time. Model baseline is tracking well.",
                recommendations=["Proceed with API endpoint tests", "Schedule mock presentation for midterm defense"]
            ))

        await session.commit()
        print("[Seed] Successfully seeded UniProject AI database with 30 students, 5 teachers, 10 proposals, 5 active projects, milestones, tasks, chat, and meetings!")

if __name__ == "__main__":
    asyncio.run(seed_database())
