import getDb from './db.js';
import { initializeDatabase } from './db.js';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const hashPassword = (password) => bcrypt.hashSync(password, 10);

let seeded = false;

export default async function seed() {
  if (seeded) return;
  const db = await getDb();

  try {
    const existingUni = await db.prepare('SELECT id FROM universities LIMIT 1').get();
    if (existingUni) {
      // Backfill demo flags on data seeded by an older version (idempotent).
      const demoEmails = [
        'arif@iubat.edu', 'sarah@iubat.edu', 'mehedi@iubat.edu', 'fatima@iubat.edu',
        'tanvir@iubat.edu', 'nusrat@iubat.edu', 'rakib@iubat.edu', 'tasnim@iubat.edu',
        'imran@iubat.edu', 'priya@iubat.edu', 'sohel@iubat.edu', 'maliha@iubat.edu',
        'rifat@iubat.edu', 'zara@iubat.edu', 'kabir@iubat.edu', 'admin@iubat.edu'
      ];
      for (const email of demoEmails) {
        await db.prepare('UPDATE users SET is_demo = 1 WHERE email = ?').run(email);
      }
      await db.prepare('UPDATE posts SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE is_demo = 1)').run();
      seeded = true;
      return;
    }

    const uniId = uuid();
    await db.prepare('INSERT INTO universities (id, name, short_name, color) VALUES (?, ?, ?, ?)').run(
      uniId, 'International University of Business Agriculture and Technology', 'IUBAT', '#111111'
    );

    // ── Departments ──
    const departments = [
      { name: 'Computer Science & Engineering', short: 'CSE' },
      { name: 'Electrical & Electronic Engineering', short: 'EEE' },
      { name: 'Business Administration', short: 'BBA' },
      { name: 'English Language & Literature', short: 'ENG' },
      { name: 'Civil Engineering', short: 'CE' },
      { name: 'Architecture', short: 'ARCH' },
      { name: 'Tourism & Hospitality Management', short: 'THM' },
      { name: 'Agriculture', short: 'AGR' },
    ];
    const deptIds = {};
    for (const dept of departments) {
      const id = uuid();
      deptIds[dept.short] = id;
      await db.prepare('INSERT INTO departments (id, university_id, name, short_name) VALUES (?, ?, ?, ?)').run(id, uniId, dept.name, dept.short);
    }

    // ── Skills ──
    const skillNames = [
      'Python', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Figma', 'UI/UX Design',
      'Marketing', 'Public Speaking', 'AWS', 'C++', 'Java', 'Machine Learning',
      'Data Science', 'Photography', 'Video Editing', 'Graphic Design', 'AutoCAD',
      'Excel', 'Content Writing', 'SEO', 'Flutter', 'Android Development',
      'Database Management', 'Cybersecurity', 'Blockchain', 'Arduino', 'Photoshop',
      'Premiere Pro', 'After Effects', 'Blender', 'SolidWorks'
    ];
    const skillIds = {};
    for (const s of skillNames) {
      const id = uuid();
      skillIds[s] = id;
      await db.prepare('INSERT INTO skills (id, name) VALUES (?, ?) ON CONFLICT DO NOTHING').run(id, s);
    }

    // ── Interests ──
    const interestNames = [
      'AI & Machine Learning', 'Startups', 'Gaming', 'Music', 'Robotics', 'Sustainability',
      'Photography', 'Fitness', 'Debate', 'Film', 'Open Source', 'Entrepreneurship',
      'Competitive Programming', 'Mobile Apps', 'Cyber Security', 'Design Thinking',
      'Social Impact', 'Creative Writing'
    ];
    const interestIds = {};
    for (const i of interestNames) {
      const id = uuid();
      interestIds[i] = id;
      await db.prepare('INSERT INTO interests (id, name) VALUES (?, ?) ON CONFLICT DO NOTHING').run(id, i);
    }

    // ── Students ──
    const passwordHash = hashPassword('demo123');
    const students = [
      { name: 'Arif Rahman', dept: 'CSE', semester: 6, email: 'arif@iubat.edu', bio: 'Full-stack developer building real products. Looking for co-founders.', skills: ['Python', 'React', 'Next.js', 'Node.js'], wants: ['Figma', 'Marketing', 'UI/UX Design'], interests: ['AI & Machine Learning', 'Startups', 'Open Source'] },
      { name: 'Sarah Khan', dept: 'CSE', semester: 4, email: 'sarah@iubat.edu', bio: 'UI/UX designer who codes. Passionate about beautiful interfaces.', skills: ['Figma', 'UI/UX Design', 'React', 'Photoshop'], wants: ['Python', 'Machine Learning'], interests: ['Design Thinking', 'Startups', 'Photography'] },
      { name: 'Mehedi Hasan', dept: 'CSE', semester: 7, email: 'mehedi@iubat.edu', bio: 'ML engineer interested in NLP and computer vision. Published 2 papers.', skills: ['Python', 'Machine Learning', 'Data Science'], wants: ['React', 'Flutter'], interests: ['AI & Machine Learning', 'Competitive Programming', 'Open Source'] },
      { name: 'Fatima Akter', dept: 'CSE', semester: 3, email: 'fatima@iubat.edu', bio: 'Learning web development. Love building useful tools for students.', skills: ['JavaScript', 'React'], wants: ['Node.js', 'Database Management', 'Next.js'], interests: ['Mobile Apps', 'Social Impact', 'Gaming'] },
      { name: 'Tanvir Ahmed', dept: 'EEE', semester: 5, email: 'tanvir@iubat.edu', bio: 'Robotics enthusiast. Building autonomous drones as a side project.', skills: ['Arduino', 'C++', 'Python'], wants: ['Machine Learning', 'React'], interests: ['Robotics', 'AI & Machine Learning', 'Gaming'] },
      { name: 'Nusrat Jahan', dept: 'BBA', semester: 6, email: 'nusrat@iubat.edu', bio: 'Marketing major with a passion for digital branding and social media.', skills: ['Marketing', 'SEO', 'Content Writing', 'Excel'], wants: ['Graphic Design', 'Video Editing'], interests: ['Entrepreneurship', 'Social Impact', 'Creative Writing'] },
      { name: 'Rakib Islam', dept: 'CSE', semester: 8, email: 'rakib@iubat.edu', bio: 'Android developer with 3 apps on Play Store. Looking for iOS partners.', skills: ['Java', 'Android Development', 'Flutter', 'Firebase'], wants: ['UI/UX Design', 'Marketing'], interests: ['Mobile Apps', 'Startups', 'Open Source'] },
      { name: 'Tasnim Ferdous', dept: 'ARCH', semester: 4, email: 'tasnim@iubat.edu', bio: 'Architecture student exploring the intersection of design and technology.', skills: ['AutoCAD', 'Blender', 'SolidWorks', 'Photoshop'], wants: ['React', 'UI/UX Design'], interests: ['Design Thinking', 'Sustainability', 'Photography'] },
      { name: 'Imran Chowdhury', dept: 'EEE', semester: 6, email: 'imran@iubat.edu', bio: 'Electronics nerd. Building IoT solutions for smart agriculture.', skills: ['Arduino', 'C++', 'Python', 'AWS'], wants: ['Flutter', 'Machine Learning'], interests: ['Robotics', 'Sustainability', 'Startups'] },
      { name: 'Priya Das', dept: 'BBA', semester: 3, email: 'priya@iubat.edu', bio: 'Finance and analytics. Exploring data-driven marketing strategies.', skills: ['Excel', 'Data Science', 'Marketing'], wants: ['Python', 'JavaScript'], interests: ['Entrepreneurship', 'AI & Machine Learning', 'Fitness'] },
      { name: 'Sohel Rana', dept: 'CSE', semester: 5, email: 'sohel@iubat.edu', bio: 'Cybersecurity researcher. CTF player and bug bounty hunter.', skills: ['Python', 'Cybersecurity', 'C++', 'Database Management'], wants: ['Machine Learning', 'Blockchain'], interests: ['Cyber Security', 'Competitive Programming', 'Gaming'] },
      { name: 'Maliha Rahman', dept: 'ENG', semester: 4, email: 'maliha@iubat.edu', bio: 'Content creator and aspiring journalist. Running a campus blog.', skills: ['Content Writing', 'SEO', 'Public Speaking'], wants: ['Graphic Design', 'Video Editing', 'Photography'], interests: ['Creative Writing', 'Film', 'Social Impact'] },
      { name: 'Rifat Hossain', dept: 'CE', semester: 7, email: 'rifat@iubat.edu', bio: 'Civil engineering meets tech. Exploring BIM and parametric design.', skills: ['AutoCAD', 'SolidWorks', 'Excel'], wants: ['Python', 'Blender'], interests: ['Sustainability', 'Design Thinking'] },
      { name: 'Zara Amin', dept: 'CSE', semester: 2, email: 'zara@iubat.edu', bio: 'Freshman developer excited about everything tech. Hackathon addict.', skills: ['JavaScript', 'Python'], wants: ['React', 'Machine Learning', 'Flutter'], interests: ['Competitive Programming', 'Startups', 'Open Source'] },
      { name: 'Kabir Uddin', dept: 'THM', semester: 5, email: 'kabir@iubat.edu', bio: 'Hospitality management student with a side passion for event planning.', skills: ['Public Speaking', 'Marketing', 'Photography'], wants: ['Graphic Design', 'Video Editing'], interests: ['Entrepreneurship', 'Music', 'Film'] },
    ];

    const userIds = [];
    for (const s of students) {
      const userId = uuid();
      userIds.push(userId);
      await db.prepare(`INSERT INTO users (id, university_id, department_id, email, password_hash, name, bio, semester, year, role, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        userId, uniId, deptIds[s.dept], s.email, passwordHash, s.name, s.bio, s.semester,
        s.semester <= 2 ? '1st Year' : s.semester <= 4 ? '2nd Year' : s.semester <= 6 ? '3rd Year' : '4th Year', 'student', 1
      );
      for (const sk of s.skills) {
        if (skillIds[sk]) await db.prepare("INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'can') ON CONFLICT DO NOTHING").run(userId, skillIds[sk]);
      }
      for (const sk of s.wants) {
        if (skillIds[sk]) await db.prepare("INSERT INTO user_skills (user_id, skill_id, type) VALUES (?, ?, 'wants') ON CONFLICT DO NOTHING").run(userId, skillIds[sk]);
      }
      for (const int of s.interests) {
        if (interestIds[int]) await db.prepare('INSERT INTO user_interests (user_id, interest_id) VALUES (?, ?) ON CONFLICT DO NOTHING').run(userId, interestIds[int]);
      }
      await db.prepare('INSERT INTO user_stats (user_id, people_helped, skills_taught, projects_joined) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').run(
        userId, Math.floor(Math.random() * 8), Math.floor(Math.random() * 5), Math.floor(Math.random() * 4)
      );
    }

    // ── Admin ──
    const adminId = uuid();
    await db.prepare(`INSERT INTO users (id, university_id, department_id, email, password_hash, name, bio, semester, year, role, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      adminId, uniId, deptIds['CSE'], 'admin@iubat.edu', hashPassword('admin123'), 'Campus Admin', 'Platform administrator for IUBAT CAMPUS.', 8, '4th Year', 'admin', 1
    );
    await db.prepare('INSERT INTO user_stats (user_id) VALUES (?) ON CONFLICT DO NOTHING').run(adminId);

    // ── Posts (realistic, diverse) ──
    const posts = [
      { user: 0, type: 'project', title: 'AI Campus Assistant', desc: 'Building an AI-powered chatbot that helps IUBAT students navigate course registration, find classrooms, and get campus info. Need frontend devs and someone who can handle the NLP backend.', tags: ['AI', 'Python', 'React', 'NLP'], category: 'Tech', max: 4 },
      { user: 1, type: 'skill_swap', title: 'Figma ↔ Python', desc: 'I can teach you Figma and UI design principles in exchange for learning Python basics and data manipulation.', tags: ['Figma', 'Python', 'Design'], category: 'Skills', teach: 'Figma', learn: 'Python' },
      { user: 3, type: 'need_help', title: 'Need help with React hooks', desc: 'Stuck on useEffect cleanup functions and custom hooks. Would appreciate if someone experienced can spend 30 mins explaining the mental model.', tags: ['React', 'JavaScript', 'Web Dev'], category: 'Academic', max: 1 },
      { user: 2, type: 'project', title: 'Research Paper: Bengali NLP', desc: 'Working on a sentiment analysis model for Bengali text. Looking for someone interested in NLP research collaboration. Could lead to a publication.', tags: ['NLP', 'Python', 'Research', 'ML'], category: 'Academic', max: 3 },
      { user: 4, type: 'project', title: 'Autonomous Drone Navigation', desc: 'Building a drone that can autonomously navigate indoor environments using computer vision. Need someone with ML experience to help with the vision pipeline.', tags: ['Robotics', 'Arduino', 'ML', 'Python'], category: 'Tech', max: 3 },
      { user: 5, type: 'need_help', title: 'Need a logo for my startup', desc: 'Starting a campus food delivery service and need a clean, modern logo. Will pay or exchange marketing consultation.', tags: ['Design', 'Branding', 'Startup'], category: 'Creative', max: 1 },
      { user: 6, type: 'offer_help', title: 'Free Android development workshop', desc: 'Hosting a 3-session workshop on building your first Android app with Kotlin. Open to all departments. No prior experience needed.', tags: ['Android', 'Kotlin', 'Workshop'], category: 'Tech', max: 20 },
      { user: 7, type: 'skill_swap', title: '3D Modeling ↔ Web Dev', desc: 'I can teach Blender 3D modeling and architectural visualization. Want to learn React and build a portfolio website.', tags: ['Blender', 'React', '3D', 'Web Dev'], category: 'Skills', teach: 'Blender', learn: 'React' },
      { user: 8, type: 'project', title: 'Smart Agriculture IoT System', desc: 'Building a sensor network for monitoring soil moisture, temperature, and humidity in the IUBAT agriculture lab. Need help with the dashboard frontend.', tags: ['IoT', 'Arduino', 'React', 'Agriculture'], category: 'Tech', max: 4 },
      { user: 9, type: 'need_help', title: 'Python for data analysis', desc: 'BBA student wanting to learn Python for business analytics. Can anyone recommend resources or mentor me weekly?', tags: ['Python', 'Data', 'Analytics'], category: 'Academic', max: 1 },
      { user: 10, type: 'discussion', title: 'Best cybersecurity certifications for students?', desc: 'Planning to get certified. Torn between CompTIA Security+, CEH, and OSCP. What have your experiences been? Which one helped you get interviews?', tags: ['Cybersecurity', 'Career', 'Certifications'], category: 'Career' },
      { user: 11, type: 'idea', title: 'Campus literary magazine', desc: 'What if we started a student-run literary magazine? We could publish poetry, short stories, essays, and photography from students across all departments.', tags: ['Writing', 'Magazine', 'Creative'], category: 'Ideas' },
      { user: 12, type: 'need_help', title: 'AutoCAD rendering optimization', desc: 'My renders are taking forever. Anyone experienced with optimizing AutoCAD 3D renders or know alternatives for faster visualization?', tags: ['AutoCAD', 'Rendering', '3D'], category: 'Academic', max: 1 },
      { user: 13, type: 'project', title: 'Hackathon Team — IUBAT Innovate 2024', desc: 'Forming a team for the upcoming inter-university hackathon. Need 2 more people — ideally one designer and one backend developer.', tags: ['Hackathon', 'Team', 'Competition'], category: 'Tech', max: 4 },
      { user: 14, type: 'event', title: 'Campus Photography Walk', desc: 'Organizing a photography walk around campus this Saturday morning. All skill levels welcome. Bring your phone or camera.', tags: ['Photography', 'Campus', 'Event'], category: 'Campus', max: 15, date: '2024-12-15', time: '08:00', location: 'Main Gate, IUBAT' },
      { user: 0, type: 'discussion', title: 'Should IUBAT switch to semester-based grading?', desc: 'Currently we have trimester system. Do you think switching to semesters would give us more time to learn deeply? Or does the fast pace keep us on track?', tags: ['IUBAT', 'Academic', 'Discussion'], category: 'Campus' },
      { user: 2, type: 'offer_help', title: 'ML study group — weekly sessions', desc: 'Starting a weekly ML study group. We will follow Andrew Ng Coursera course together and solve problems. Sundays 4 PM in the CSE lab.', tags: ['ML', 'Study Group', 'Python'], category: 'Academic' },
      { user: 5, type: 'skill_swap', title: 'Marketing ↔ Graphic Design', desc: 'I know digital marketing inside out. Looking for someone who can teach me Photoshop and Illustrator.', tags: ['Marketing', 'Design', 'Photoshop'], category: 'Skills', teach: 'Marketing', learn: 'Graphic Design' },
    ];

    for (const p of posts) {
      const postId = uuid();
      await db.prepare(`INSERT INTO posts (id, user_id, university_id, type, title, description, category, max_people, current_people, skill_teach, skill_learn, event_date, event_time, location, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        postId, userIds[p.user], uniId, p.type, p.title, p.desc, p.category || null,
        p.max || null, 1, p.teach || null, p.learn || null, p.date || null, p.time || null, p.location || null, 1
      );
      for (const tag of p.tags) {
        await db.prepare('INSERT INTO post_tags (post_id, tag) VALUES (?, ?) ON CONFLICT DO NOTHING').run(postId, tag);
      }
    }

    // ── Comments on posts (to feel alive) ──
    const firstPostRows = await db.prepare('SELECT id FROM posts ORDER BY created_at LIMIT 5').all();
    if (firstPostRows.length >= 3) {
      await db.prepare('INSERT INTO comments (id, post_id, user_id, content) VALUES (?, ?, ?, ?)').run(uuid(), firstPostRows[0].id, userIds[3], 'This sounds amazing! I can help with the React frontend. DM me.');
      await db.prepare('INSERT INTO comments (id, post_id, user_id, content) VALUES (?, ?, ?, ?)').run(uuid(), firstPostRows[0].id, userIds[2], 'I could help with the NLP backend. I have experience with transformers.');
      await db.prepare('INSERT INTO comments (id, post_id, user_id, content) VALUES (?, ?, ?, ?)').run(uuid(), firstPostRows[1].id, userIds[0], 'Interested! I have been wanting to learn Figma properly.');
      await db.prepare('INSERT INTO comments (id, post_id, user_id, content) VALUES (?, ?, ?, ?)').run(uuid(), firstPostRows[2].id, userIds[0], 'Sure, happy to help. The key insight is that useEffect runs after render. Let me know your schedule.');
    }

    // ── Courses ──
    const courses = [
      { code: 'CSE101', name: 'Introduction to Computer Science', dept: 'CSE', credits: 3 },
      { code: 'CSE201', name: 'Data Structures & Algorithms', dept: 'CSE', credits: 3 },
      { code: 'CSE301', name: 'Database Management Systems', dept: 'CSE', credits: 3 },
      { code: 'CSE310', name: 'Operating Systems', dept: 'CSE', credits: 3 },
      { code: 'CSE350', name: 'Software Engineering', dept: 'CSE', credits: 3 },
      { code: 'CSE401', name: 'Machine Learning', dept: 'CSE', credits: 3 },
      { code: 'CSE410', name: 'Computer Networks', dept: 'CSE', credits: 3 },
      { code: 'EEE101', name: 'Electrical Circuit Analysis', dept: 'EEE', credits: 3 },
      { code: 'EEE201', name: 'Digital Electronics', dept: 'EEE', credits: 3 },
      { code: 'EEE301', name: 'Microprocessors & Embedded Systems', dept: 'EEE', credits: 3 },
      { code: 'BBA101', name: 'Principles of Management', dept: 'BBA', credits: 3 },
      { code: 'BBA201', name: 'Marketing Management', dept: 'BBA', credits: 3 },
      { code: 'BBA301', name: 'Financial Accounting', dept: 'BBA', credits: 3 },
      { code: 'ENG101', name: 'English Composition', dept: 'ENG', credits: 3 },
      { code: 'ENG201', name: 'Creative Writing', dept: 'ENG', credits: 3 },
      { code: 'CE201', name: 'Structural Analysis', dept: 'CE', credits: 3 },
      { code: 'ARCH201', name: 'Architectural Design Studio', dept: 'ARCH', credits: 4 },
    ];
    for (const c of courses) {
      await db.prepare('INSERT INTO courses (id, university_id, department_id, code, name, credits) VALUES (?, ?, ?, ?, ?, ?)').run(uuid(), uniId, deptIds[c.dept], c.code, c.name, c.credits);
    }

    // ── Faculty ──
    const facultyList = [
      { name: 'Dr. Aminul Islam', title: 'Professor', dept: 'CSE', email: 'aminul@iubat.edu', bio: 'AI and machine learning researcher with 15+ publications.' },
      { name: 'Dr. Farhana Sultana', title: 'Associate Professor', dept: 'CSE', email: 'farhana@iubat.edu', bio: 'Expert in database systems and data engineering.' },
      { name: 'Dr. Kamrul Hasan', title: 'Professor', dept: 'EEE', email: 'kamrul@iubat.edu', bio: 'Power systems and renewable energy specialist.' },
      { name: 'Dr. Nazmul Haque', title: 'Assistant Professor', dept: 'CSE', email: 'nazmul@iubat.edu', bio: 'Software engineering and agile methodologies researcher.' },
      { name: 'Dr. Sadia Afroz', title: 'Associate Professor', dept: 'BBA', email: 'sadia@iubat.edu', bio: 'International business and strategic management expert.' },
      { name: 'Dr. Mahbubur Rahman', title: 'Professor', dept: 'CE', email: 'mahbubur@iubat.edu', bio: 'Structural engineering and earthquake-resistant design.' },
      { name: 'Dr. Tahmina Begum', title: 'Associate Professor', dept: 'ENG', email: 'tahmina@iubat.edu', bio: 'Postcolonial literature and discourse analysis.' },
      { name: 'Ar. Khalid Mahmud', title: 'Assistant Professor', dept: 'ARCH', email: 'khalid@iubat.edu', bio: 'Sustainable architecture and green building design.' },
    ];
    const facultyIds = [];
    for (const f of facultyList) {
      const fid = uuid();
      facultyIds.push(fid);
      await db.prepare('INSERT INTO faculty (id, university_id, department_id, name, title, email, bio) VALUES (?, ?, ?, ?, ?, ?, ?)').run(fid, uniId, deptIds[f.dept], f.name, f.title, f.email, f.bio);
    }
    // Faculty reviews
    await db.prepare('INSERT INTO faculty_reviews (id, faculty_id, user_id, teaching_quality, explanation, workload, exam_difficulty) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uuid(), facultyIds[0], userIds[0], 5, 4, 3, 4);
    await db.prepare('INSERT INTO faculty_reviews (id, faculty_id, user_id, teaching_quality, explanation, workload, exam_difficulty) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uuid(), facultyIds[0], userIds[2], 4, 5, 4, 3);
    await db.prepare('INSERT INTO faculty_reviews (id, faculty_id, user_id, teaching_quality, explanation, workload, exam_difficulty) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uuid(), facultyIds[1], userIds[0], 4, 4, 3, 3);

    // ── Clubs ──
    const clubs = [
      { name: 'IUBAT Programming Club', desc: 'Competitive programming, hackathons, and coding workshops.', members: 85, recruiting: 1 },
      { name: 'Robotics Society', desc: 'Building robots, drones, and IoT projects.', members: 42, recruiting: 1 },
      { name: 'Business & Entrepreneurship Club', desc: 'Startup pitches, business plan competitions, and networking.', members: 120, recruiting: 1 },
      { name: 'Debate Society', desc: 'Inter-university debate competitions and public speaking workshops.', members: 65, recruiting: 1 },
      { name: 'Photography Club', desc: 'Photo walks, exhibitions, and editing workshops.', members: 55, recruiting: 1 },
      { name: 'Cultural Club', desc: 'Music, drama, dance, and cultural events.', members: 90, recruiting: 0 },
      { name: 'IEEE IUBAT Student Branch', desc: 'Technical seminars, paper presentations, and industry visits.', members: 75, recruiting: 1 },
      { name: 'Community Service Club', desc: 'Blood drives, teaching underprivileged children, environmental cleanups.', members: 48, recruiting: 1 },
    ];
    for (const c of clubs) {
      await db.prepare('INSERT INTO clubs (id, university_id, name, description, member_count, is_recruiting) VALUES (?, ?, ?, ?, ?, ?)').run(uuid(), uniId, c.name, c.desc, c.members, c.recruiting);
    }

    // ── Some connections (so messaging has content) ──
    const conn1 = uuid();
    await db.prepare(`INSERT INTO connections (id, from_user_id, to_user_id, status, context) VALUES (?, ?, ?, 'accepted', 'Matched on skill swap: Figma ↔ Python')`).run(conn1, userIds[0], userIds[1]);
    await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(uuid(), conn1, userIds[1], 'Hey Arif! I saw your profile — would love to swap Figma for Python knowledge!');
    await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(uuid(), conn1, userIds[0], 'Hey Sarah! That sounds great. When are you free this week?');
    await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(uuid(), conn1, userIds[1], 'How about Thursday after 3 PM? We can meet at the CSE lab.');

    const conn2 = uuid();
    await db.prepare(`INSERT INTO connections (id, from_user_id, to_user_id, status, context) VALUES (?, ?, ?, 'accepted', 'AI Campus Assistant project')`).run(conn2, userIds[0], userIds[2]);
    await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(uuid(), conn2, userIds[2], 'Arif bhai, I am interested in the AI Campus Assistant project. Can I join?');
    await db.prepare('INSERT INTO messages (id, connection_id, sender_id, content) VALUES (?, ?, ?, ?)').run(uuid(), conn2, userIds[0], 'Of course! Welcome aboard. Let me add you to the group.');

    // ── Notifications for Arif ──
    await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message, read) VALUES (?, ?, 'connection', ?, ?, 0)`).run(uuid(), userIds[0], 'Sarah Khan connected with you', 'You can now message each other!');
    await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message, read) VALUES (?, ?, 'interest', ?, ?, 0)`).run(uuid(), userIds[0], 'Fatima is interested in your project', 'Someone expressed interest in AI Campus Assistant');
    await db.prepare(`INSERT INTO notifications (id, user_id, type, title, message, read) VALUES (?, ?, 'comment', ?, ?, 1)`).run(uuid(), userIds[0], 'Mehedi commented on your post', 'I could help with the NLP backend. I have experience with transformers.');

    seeded = true;
    console.log('✅ Database seeded with rich IUBAT data: 15 students, 18 posts, 17 courses, 8 faculty, 8 clubs');
  } catch (err) {
    console.error('Seed error:', err);
  }
}
