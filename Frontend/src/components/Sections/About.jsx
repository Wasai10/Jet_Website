import React from 'react'
import { motion } from 'framer-motion'
import { Eye, Target, Users, HeartHandshake, Globe, GraduationCap, Briefcase, Award } from 'lucide-react'

const ministryGoals = [
    {
        title: 'Evangelism & Mission',
        description: 'Advancing the Christian faith and values through preaching, fellowship, mentorship, and discipleship.',
        icon: Globe,
    },
    {
        title: 'Family Values',
        description: 'Advocating for godly family life, healthy relationships, marriage, and victorious Christian living.',
        icon: HeartHandshake,
    },
    {
        title: 'Career Development',
        description: 'Promoting education, career seminars, and mentorship to empower young people toward their dreams.',
        icon: GraduationCap,
    },
    {
        title: 'Economic Empowerment',
        description: 'Spearheading entrepreneurship, investment, and socio-economic development projects in the community.',
        icon: Briefcase,
    },
    {
        title: 'Leadership & Governance',
        description: 'Identifying, training, and equipping responsible leaders and stewards to impact society.',
        icon: Award,
    },
]

export default function About() {
    return (
        <section id="about" className="relative w-full py-12 sm:py-20 md:py-32 bg-slate-50 dark:bg-[#001726] text-foreground overflow-hidden">
            {/* Background design elements */}
            <div className="absolute top-1/4 right-0 w-96 h-96 bg-[radial-gradient(circle,rgba(0,150,255,0.05),transparent_60%)] pointer-events-none" />
            <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-[radial-gradient(circle,rgba(135,206,235,0.05),transparent_60%)] pointer-events-none" />

            {/* Subtle textured grid background for depth */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
                backgroundImage: `radial-gradient(rgba(100,100,100,0.3) 1px, transparent 1px)`,
                backgroundSize: '24px 24px'
            }} />

            {/* Cathedral Silhouette Corner Decorations */}
            <div className="absolute top-12 left-12 w-48 h-48 opacity-[0.02] pointer-events-none text-foreground hidden lg:block">
                <svg viewBox="0 0 100 100" fill="currentColor" className="w-full h-full">
                    <path d="M50 5 L60 30 L55 30 L55 95 L45 95 L45 30 L40 30 Z M20 40 L30 55 L27 55 L27 95 L13 95 L13 55 L10 55 Z M80 40 L90 55 L87 55 L87 95 L73 95 L73 55 L70 55 Z" />
                </svg>
            </div>
            <div className="absolute bottom-12 right-12 w-64 h-64 opacity-[0.02] pointer-events-none text-foreground hidden lg:block">
                <svg viewBox="0 0 100 100" fill="currentColor" className="w-full h-full">
                    <path d="M50 5 L60 30 L55 30 L55 95 L45 95 L45 30 L40 30 Z M20 40 L30 55 L27 55 L27 95 L13 95 L13 55 L10 55 Z M80 40 L90 55 L87 55 L87 95 L73 95 L73 55 L70 55 Z" />
                </svg>
            </div>

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                {/* FIRST ROW: Visuals / Image & Narrative */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={{
                        visible: { transition: { staggerChildren: 0.2 } }
                    }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center mb-8 md:mb-10"
                >

                    {/* LEFT COLUMN: Visuals / Image Group */}
                    <motion.div
                        variants={{
                            hidden: { opacity: 0, x: -40 },
                            visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: "easeOut" } }
                        }}
                        className="lg:col-span-5 relative order-2 lg:order-1"
                    >
                        {/* Main Image Frame */}
                        <div className="relative rounded-2xl overflow-hidden border border-foreground/10 shadow-2xl group">
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 dark:from-[#001726]/80 via-transparent to-transparent z-10 opacity-60 group-hover:opacity-40 transition-opacity duration-500" />
                            <img
                                src="https://res.cloudinary.com/dxeuvtxys/image/upload/q_auto/f_auto/v1779201944/Jet_team_cprlcf.jpg"
                                alt="JET Ministries Team"
                                className="w-full h-48 sm:h-64 lg:h-[380px] object-cover object-center transform transition-transform duration-700 group-hover:scale-105"
                            />
                            {/* Floating Badge */}
                            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/20 text-white text-[11px] sm:text-xs font-semibold">
                                <Users className="w-3.5 h-3.5 text-[#0096FF]" />
                                <span>Our Ministry Family</span>
                            </div>
                        </div>
                    </motion.div>

                    {/* RIGHT COLUMN: Content */}
                    <motion.div
                        variants={{
                            hidden: { opacity: 0, x: 40 },
                            visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: "easeOut" } }
                        }}
                        className="lg:col-span-7 flex flex-col space-y-4 sm:space-y-6 order-1 lg:order-2"
                    >
                        {/* Eyebrow tag */}
                        <span className="text-[#0096FF] dark:text-[#87CEEB] text-xs font-semibold uppercase tracking-widest">
                            About JET Ministries
                        </span>

                        {/* Heading */}
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground leading-tight">
                            Transforming Lives, Building Community, and Spreading Hope
                        </h2>

                        {/* Introductory Narrative */}
                        <p className="text-foreground/80 text-sm sm:text-[16px] leading-relaxed font-normal">
                            JET Ministries International is a community of believers dedicated to experiencing God's love and sharing it with the world. We believe that through fellowship, worship, and study, we grow together as a family in Christ to impact our society positively.
                        </p>

                        {/* Vision & Mission Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                            {/* Vision Card */}
                            <div className="bg-foreground/5 backdrop-blur-sm border border-foreground/10 p-6 rounded-xl transition-all duration-300 hover:bg-foreground/10 hover:border-foreground/15 hover:scale-[1.02]">
                                <div className="flex items-center space-x-3 mb-3">
                                    <div className="p-2 bg-[#0096FF]/10 rounded-lg text-[#0096FF]">
                                        <Eye className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-bold text-foreground text-base">Our Vision</h3>
                                </div>
                                <p className="text-sm text-foreground/70 leading-relaxed font-light">
                                    To develop a generation to impact the whole world for Jesus Christ turning them to be fully committed followers of Him.
                                </p>
                            </div>

                            {/* Mission Card */}
                            <div className="bg-foreground/5 backdrop-blur-sm border border-foreground/10 p-6 rounded-xl transition-all duration-300 hover:bg-foreground/10 hover:border-foreground/15 hover:scale-[1.02]">
                                <div className="flex items-center space-x-3 mb-3">
                                    <div className="p-2 bg-[#87CEEB]/10 rounded-lg text-[#87CEEB]">
                                        <Target className="w-5 h-5" />
                                    </div>
                                    <h3 className="font-bold text-foreground text-base">Our Mission</h3>
                                </div>
                                <p className="text-sm text-foreground/70 leading-relaxed font-light">
                                    To prepare God's people for the works of service that the body of Christ may be built. (Ephesians 4:12)
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={{
                        visible: { transition: { staggerChildren: 0.12 } }
                    }}
                    className="flex flex-wrap justify-center gap-3 sm:gap-4 max-w-6xl mx-auto"
                >
                    {ministryGoals.map(({ title, description, icon: Icon }) => (
                        <motion.div
                            key={title}
                            variants={{
                                hidden: { opacity: 0, y: 30 },
                                visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
                            }}
                            className="flex items-start gap-3 bg-foreground/5 backdrop-blur-sm border border-foreground/10 p-3.5 sm:p-4 rounded-xl shadow-md w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.75rem)] text-left cursor-default select-text"
                        >
                            {/* Icon Container */}
                            <div className="w-8 h-8 rounded-full bg-[#0096FF]/10 border border-[#0096FF]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                <Icon className="w-4 h-4 text-[#0096FF] dark:text-[#87CEEB]" aria-hidden="true" />
                            </div>
                            {/* Text Info */}
                            <div className="flex-grow min-w-0">
                                <h4 className="text-sm font-bold text-foreground leading-tight">
                                    {title}
                                </h4>
                                <p className="text-[11px] sm:text-xs text-foreground/65 leading-snug mt-0.5">
                                    {description}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    )
}
