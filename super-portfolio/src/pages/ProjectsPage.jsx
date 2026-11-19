import React from "react";
import { Container } from "react-bootstrap";
import MainLayout from "../layouts/MainLayout";
import DimensionToggle from "../components/ui/DimensionToggle";
import UISkinEngine from "../components/home/UniverseArchitectureSection";
import { BsGithub, BsGlobe, BsArrowRight, BsCodeSlash } from "react-icons/bs";
import styles from "./ProjectsPage.module.css";

// TIER 1: CORE CASE STUDIES
const FEATURED_PROJECTS = [
    {
        title: "Professional Nutritionist Portal",
        id: "CASE_01",
        tags: "Next.js · TypeScript · SEO-Driven Architecture",
        context: "Professional web platform built to support real content publishing, long-term scalability and performance optimization.",
        challenge: "Design a modular architecture capable of handling dynamic blog content while maintaining <strong>SEO performance</strong> and clean routing structure.",
        implementation: [
            "Built with <strong>Next.js App Router</strong> and <strong>TypeScript</strong> for type-safety.",
            "Structured dynamic routes for content scalability and performance.",
            "Implemented advanced <strong>SEO metadata strategies</strong> and asset optimization.",
            "Modular component architecture using <strong>Tailwind CSS</strong> and <strong>Framer Motion</strong>."
        ],
        impact: "Optimized load performance with clean Lighthouse results and a production-ready infrastructure ready for future expansion.",
        learned: "Balancing <strong>SEO strategy</strong>, developer experience and performance in a real-world professional environment.",
        links: { github: "https://github.com/CXarlosss/Pagina_De_Nutricionista", demo: "https://pagina-de-nutricionista-2j9ud676x-carlos-projects-ac914b64.vercel.app/" }
    },
    {
        title: "OP_Task: Management System",
        id: "CASE_02",
        tags: "React · TypeScript · Role-Based Architecture",
        context: "Full-stack application designed to manage projects, tasks and team roles with authentication and permission control.",
        challenge: "Implement a scalable task management system with structured <strong>role permissions</strong> and complex state synchronization.",
        implementation: [
            "React + TypeScript frontend with a highly <strong>modular folder architecture</strong>.",
            "React Router v6 and <strong>TanStack Query</strong> for server state management.",
            "Structured component separation to ensure long-term maintainability.",
            "Full implementation of <strong>role-based logic</strong> and secure user flows."
        ],
        impact: "Successfully built a complete management dashboard with clean state flow, demonstrating the ability to structure medium-scale systems.",
        learned: "The critical importance of <strong>predictable state flow</strong> and component isolation in growing systems.",
        links: { github: "https://github.com/CXarlosss/OP_Task", demo: "https://spiffy-youtiao-e5d23a.netlify.app/" }
    },
    {
        title: "LocalMarket MVP",
        id: "CASE_03",
        tags: "React · Node.js · MongoDB",
        context: "Bootcamp final project focused on connecting local businesses with customers through a unified digital marketplace.",
        challenge: "Design a full CRUD platform with inventory management, secure transactions, and scalable <strong>backend services</strong>.",
        implementation: [
            "React frontend with <strong>Redux</strong> for centralized state management.",
            "RESTful API architected with <strong>Node.js</strong> and <strong>Express</strong>.",
            "<strong>MongoDB</strong> data modeling for complex product inventory and user relationships.",
            "Awarded 'Best Project' of the cohort for technical execution and vision."
        ],
        impact: "Delivered a complete end-to-end MVP with <strong>modular frontend components</strong> and a structured backend API.",
        learned: "How to coordinate frontend and backend logic while maintaining a strict <strong>separation of concerns</strong>.",
        links: { github: "https://github.com/CXarlosss/ProyectoFinal", demo: "https://flourishing-baklava-adefd3.netlify.app/" }
    }
];

// TIER 2: TECHNICAL EXPERIMENTS
const ADDITIONAL_PROJECTS = [
    {
        title: "Calorie Tracker",
        stack: "React · TypeScript · Recharts",
        description: "Modern application for food and exercise management with visual data tracking.",
        link: "https://github.com/CXarlosss/CalorieTraker.git"
    },
    {
        title: "TripCount",
        stack: "React · Node.js · Express",
        description: "Expense sharing application designed for travel groups and shared communities.",
        link: "https://github.com/CXarlosss/TripCount"
    },
    {
        title: "Cinema Hub",
        stack: "React · TMDb API · Node.js",
        description: "Movie exploration platform with real-time data ingestion and filtering.",
        link: "https://github.com/CXarlosss/Cinema"
    },
    {
        title: "Finance Control",
        stack: "React · TypeScript · Tailwind",
        description: "Intuitive personal finance manager with category tracking and real-time state.",
        link: "https://github.com/CXarlosss/control-gastos"
    },
    {
        title: "Tip Calculator",
        stack: "React · TypeScript · Vite",
        description: "Precision utility for order calculation and service fee distribution.",
        link: "https://github.com/CXarlosss/calculador-propinas"
    }
];

const ProjectsPage = () => {
    return (
        <MainLayout>
            <div className={styles.pageWrapper}>
                <Container>
                    <header className={styles.pageHeader}>
                        <div className={styles.headerMeta}>
                            <span className={styles.serial}>SELECTED_WORK_2026</span>
                            <DimensionToggle />
                        </div>
                        <h1 className={styles.pageTitle}>Case Studies</h1>
                        <p className={styles.pageSubtitle}>
                            A focused selection of technical implementations where architecture, performance, and impact meet.
                        </p>
                    </header>

                    {/* MAIN CASE STUDIES */}
                    <div className={styles.featuredList}>
                        {FEATURED_PROJECTS.map((project) => (
                            <article key={project.id} className={styles.caseStudy}>
                                <div className={styles.caseMeta}>
                                    <span className={styles.projectId}>{project.id}</span>
                                    <div className={styles.caseLinks}>
                                        <a href={project.links.github} target="_blank" rel="noreferrer"><BsGithub /></a>
                                        <a href={project.links.demo} target="_blank" rel="noreferrer"><BsGlobe /></a>
                                    </div>
                                </div>

                                <h2 className={styles.caseTitle}>{project.title}</h2>
                                <span className={styles.caseTags}>{project.tags}</span>

                                <div className={styles.caseContent}>
                                    <section className={styles.section}>
                                        <h3 className={styles.label}>Context</h3>
                                        <p dangerouslySetInnerHTML={{ __html: project.context }} />
                                    </section>

                                    <section className={styles.section}>
                                        <h3 className={styles.label}>Challenge</h3>
                                        <p dangerouslySetInnerHTML={{ __html: project.challenge }} />
                                    </section>

                                    <section className={styles.section}>
                                        <h3 className={styles.label}>Implementation</h3>
                                        <ul className={styles.bulletList}>
                                            {project.implementation.map((item, i) => (
                                                <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                                            ))}
                                        </ul>
                                    </section>

                                    <div className={styles.resultsGrid}>
                                        <section className={styles.impactBox}>
                                            <h3 className={styles.smallLabel}>Impact</h3>
                                            <p dangerouslySetInnerHTML={{ __html: project.impact }} />
                                        </section>
                                        <section className={styles.learnedBox}>
                                            <h3 className={styles.smallLabel}>Key Learning</h3>
                                            <p dangerouslySetInnerHTML={{ __html: project.learned }} />
                                        </section>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* ADDITIONAL REPOSITORY */}
                    <section className={styles.additionalSection}>
                        <header className={styles.additionalHeader}>
                            <h2 className={styles.additionalTitle}>Additional Projects</h2>
                            <p>A collection of technical prototypes and targeted experiments.</p>
                        </header>

                        <div className={styles.additionalGrid}>
                            {ADDITIONAL_PROJECTS.map((project, i) => (
                                <a key={i} href={project.link} target="_blank" rel="noreferrer" className={styles.additionalCard}>
                                    <div className={styles.cardHeader}>
                                        <BsCodeSlash className={styles.cardIcon} />
                                        <BsArrowRight className={styles.arrowIcon} />
                                    </div>
                                    <h3>{project.title}</h3>
                                    <span className={styles.cardStack}>{project.stack}</span>
                                    <p>{project.description}</p>
                                </a>
                            ))}
                        </div>
                    </section>

                    <footer className={styles.engineFooter}>
                        <UISkinEngine />
                    </footer>
                </Container>
            </div>
        </MainLayout>
    );
};

export default ProjectsPage;
