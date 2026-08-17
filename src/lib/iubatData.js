// Real IUBAT data — sourced from the verified dataset provided by the owner.
// Every entry is either VERIFIED (official directory/curriculum) or deliberately absent.
// No fake students, reviews, events, or buildings are added here.

export function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export const university = {
  name: 'International University of Business Agriculture and Technology',
  short_name: 'IUBAT',
  website: 'https://iubat.edu/',
  address: '4 Embankment Drive Road, Sector-10, Uttara, Dhaka-1230, Bangladesh',
  campus_size: '20 Bighas (approximately 5.5 acres)',
  lat: 23.8883,
  lng: 90.3909,
  color: '#0a5bd3',
};

export const colleges = [
  { key: 'CBA', name: 'College of Business Administration' },
  { key: 'CEAT', name: 'College of Engineering and Technology' },
  { key: 'CAAS', name: 'College of Arts and Sciences' },
  { key: 'CAS', name: 'College of Agricultural Sciences' },
  { key: 'CTHM', name: 'College of Tourism and Hospitality Management' },
  { key: 'CON', name: 'College of Nursing' },
];

export const departments = [
  { key: 'cse', name: 'Computer Science & Engineering', short: 'CSE', college: 'CEAT' },
  { key: 'ce', name: 'Civil Engineering', short: 'CE', college: 'CEAT' },
  { key: 'me', name: 'Mechanical Engineering', short: 'ME', college: 'CEAT' },
  { key: 'eee', name: 'Electrical & Electronic Engineering', short: 'EEE', college: 'CEAT' },
  { key: 'cba', name: 'Business Administration', short: 'BBA', college: 'CBA' },
  { key: 'agr', name: 'Agriculture', short: 'AGR', college: 'CAS' },
  { key: 'thm', name: 'Tourism & Hospitality Management', short: 'THM', college: 'CTHM' },
  { key: 'eng', name: 'English & Modern Languages', short: 'ENG', college: 'CAAS' },
  { key: 'econ', name: 'Economics', short: 'ECON', college: 'CAAS' },
  { key: 'con', name: 'Nursing', short: 'BSN', college: 'CON' },
];

export const programs = [
  { name: 'Bachelor of Computer Science and Engineering (BCSE)', level: 'Undergraduate', dept: 'cse' },
  { name: 'Bachelor of Science in Civil Engineering (BSCE)', level: 'Undergraduate', dept: 'ce' },
  { name: 'Bachelor of Science in Electrical & Electronic Engineering (BSEEE)', level: 'Undergraduate', dept: 'eee' },
  { name: 'Bachelor of Science in Mechanical Engineering (BSME)', level: 'Undergraduate', dept: 'me' },
  { name: 'Bachelor of Business Administration (BBA)', level: 'Undergraduate', dept: 'cba' },
  { name: 'Bachelor of Science in Agriculture (BSAg)', level: 'Undergraduate', dept: 'agr' },
  { name: 'Bachelor of Arts in Tourism and Hospitality Management (BATHM)', level: 'Undergraduate', dept: 'thm' },
  { name: 'Bachelor of Arts in Economics (BAEcon)', level: 'Undergraduate', dept: 'econ' },
  { name: 'Bachelor of Arts in English (BAEng)', level: 'Undergraduate', dept: 'eng' },
  { name: 'Bachelor of Science in Nursing (BSN)', level: 'Undergraduate', dept: 'con' },
  { name: 'Master of Business Administration (MBA)', level: 'Graduate', dept: 'cba' },
  { name: 'Master of Public Health (MPH)', level: 'Graduate', dept: 'con' },
  { name: 'MSc in Computer Science and Engineering', level: 'Graduate', dept: 'cse' },
  { name: 'MSc in Civil Engineering', level: 'Graduate', dept: 'ce' },
];

export const courses = [
  // BBA
  { code: 'ACC 101', name: 'Financial Accounting', dept: 'cba' },
  { code: 'BUS 201', name: 'Business Communications', dept: 'cba' },
  { code: 'BUS 490', name: 'Practicum', dept: 'cba' },
  { code: 'MGT 202', name: 'Legal Environment of Business', dept: 'cba' },
  { code: 'MGT 403', name: 'Strategic Management', dept: 'cba' },
  { code: 'MKT 302', name: 'Consumer Behavior', dept: 'cba' },
  { code: 'MKT 402', name: 'International Marketing', dept: 'cba' },
  { code: 'FIN 402', name: 'Commercial Bank Management', dept: 'cba' },
  { code: 'FIN 405', name: 'International Financial Management', dept: 'cba' },
  { code: 'CSC 383', name: 'Programming (JAVA)', dept: 'cse' },
  { code: 'CSC 393', name: 'Web Page Designing', dept: 'cse' },
  { code: 'CSC 465', name: 'Data Communication', dept: 'cse' },
  { code: 'ECO 101', name: 'Principles of Microeconomics', dept: 'econ' },
  { code: 'ECO 102', name: 'Principles of Macroeconomics', dept: 'econ' },
  { code: 'ENG 101', name: 'Basic English Composition', dept: 'eng' },
  { code: 'MAT 107', name: 'Mathematics', dept: 'cba' },
  // CSE
  { code: 'CSE 183', name: 'Programming (C)', dept: 'cse' },
  { code: 'CSE 197', name: 'Assembly Language', dept: 'cse' },
  { code: 'CSE 307', name: 'Operating Systems', dept: 'cse' },
  { code: 'CSE 437', name: 'Compiler Design', dept: 'cse' },
  { code: 'CSE 469', name: 'Software Engineering', dept: 'cse' },
  { code: 'CSE 490', name: 'Practicum', dept: 'cse' },
  { code: 'CSE 496', name: 'Comprehensive', dept: 'cse' },
  // Civil
  { code: 'CSC 103', name: 'Fundamentals of Computers', dept: 'cse' },
  { code: 'EEN 183', name: 'Circuit Analysis', dept: 'eee' },
  { code: 'CEN 160', name: 'Civil Engineering Drawing', dept: 'ce' },
  { code: 'CEN 180', name: 'Civil Engineering Drawing', dept: 'ce' },
  { code: 'CEN 268', name: 'Fluid Mechanics Lab', dept: 'ce' },
  { code: 'CEN 341', name: 'Geotechnical Engineering', dept: 'ce' },
  { code: 'CEN 377', name: 'Geotechnical Engineering', dept: 'ce' },
  { code: 'CEN 405', name: 'Disaster Mitigation', dept: 'ce' },
  { code: 'CEN 409', name: 'Structural Analysis and Design', dept: 'ce' },
  { code: 'CEN 410', name: 'Structural Analysis and Design', dept: 'ce' },
  { code: 'CEN 411', name: 'Coastal Engineering', dept: 'ce' },
  { code: 'CEN 473', name: 'Traffic Planning and Management', dept: 'ce' },
  { code: 'CEN 483', name: 'Environmental Pollution and Control', dept: 'ce' },
  { code: 'CEN 485', name: 'Pre-stressed Concrete', dept: 'ce' },
  { code: 'CEN 489', name: 'Bridge Engineering', dept: 'ce' },
  // Tourism
  { code: 'THM 111', name: 'Introduction to Lodging', dept: 'thm' },
  { code: 'THM 115', name: 'Front Office Management', dept: 'thm' },
  { code: 'THM 116', name: 'Front Office Lab', dept: null },
  { code: 'THM 234', name: 'Bakery and Patisseries Lab', dept: 'thm' },
  { code: 'THM 351', name: 'Hospitality Facility Operation', dept: 'thm' },
  { code: 'THM 405', name: 'Strategic Management', dept: 'thm' },
  { code: 'THM 490', name: 'Field Work and Dissertation', dept: 'thm' },
];

// Faculty grouped by department (regular faculty)
export const facultyGroups = {
  cse: [
    'Prof. Dr. Utpal Kanti Das', 'Dr. Rashedul Islam', 'Dr. Ishtiak Al Mamoon', 'Dr. Saima Ali',
    'Dr. Suvash Chandra Paul', 'Dr. Muhammad Enamul Quadir', 'Dr. Soumik Nafis Sadeek', 'Dr. Abhijit Saha',
    'Dr. Md. Golam Morshed', 'Dr. Md. Shafenoor Amin', 'Dr. Abdul Awal', 'Dr. Md. Alomgir Hossain',
    'Dr. Sujan Chandra Roy', 'Ferdaus Anam Jibon', 'Krishna Das', 'Md. Alamgir Bhuyan',
    'Arifa Tur Rahman', 'Syeda Rezwana Jannat', 'Md. Abdul Basit', 'Anisuzzaman Khan',
    'Rifat Sumona Mollik', 'Matiur Rahman Raju', 'Mohammad Osman Ghone', 'Ishraq Tasnim Hossain',
    'Engr. Md. Anisur Rahman', 'Mr. Nahidul Islam', 'Md. Alamin Talukder', 'M. M. Rakibul Hasan',
    'Saidur Rahman', 'Shahinur Alam', 'Suhala Lamia', 'Tanzina Tasnim Bithi',
    'Rubayea Ferdows', 'Toyeer-E-Ferdous', 'Mousumi Ahmed Mimi', 'Prof. Dr. Ehteshamul Haque',
    'Nusrath Tabassum', 'Engr. A.S.M. Shakil Ahamed', 'Md. Hasibul Islam', 'Asma Ul Hosna',
    'Ms. Moumitu Tasnim', 'Abdullah Mohammad Sakib', 'Jabunnesa Jahan Sara', 'Sajia Bintea Jahangir',
    'Mahedi Hasan', 'Md. Asif Hossain', 'Md. Mazidur Rahman', 'Nashia Alam Liana',
    'Jamiul Fawayed Piyas', 'Md. Emdadul Haque', 'Mr. Farhan Fahad Tonmoy', 'Md. Safwan Kabir Bhuiya',
    'Saif Ahmed Santo', 'Kashfi Shormita Kushal', 'Md. Masud Rana', 'D.M. Arif Afsar',
    'S. M. Rifatur Rana', 'Naeem Mia', 'Md. Khairul Islam', 'Sheekar Banerjee',
    'Md. Min Khayer', 'Jubair Ahmed Nabin', 'Suzad Mohammad', 'Momtazul Arefin Labib',
    'Md. Nazir Ahmed', 'Afsana Akter Lija', 'Asad Bin Shahid Mahin', 'Shahriar Raj',
    'Avijit Biswas', 'Faniyam Maria Mansia', 'Kazi Johir Raihan Suny', 'Puja Dey',
    'Md. Faihaj Alam Topu', 'Fahim Shakil Tamim', 'Jannatul Ferdous', 'Dipta Mohon Das',
    'Snaholata Mondal', 'Md. Sakif Alam', 'Saha Kuljit Shantanu', 'Anamika Rani Nath',
    'Md. Rawnak Saif Adib',
  ],
  cba: [
    'Dr. Mozaffar Alam Chowdhury', 'Professor Dr. Abdur Rab', 'Dr. Sheikh Shamim Hasnain', 'Dr. Khaled Shams Chisty',
    'Dr. Arif Rana', 'Dr. Md. Afzal Hossain', 'Abdullah Al Yousuf Khan', 'Swapan Kumar Saha',
    'Dr. Md. Moniruzzaman', 'Zahir Rayhan Selim', 'Dr. Md. Sohel Rana', 'Dr. Mohammad Moshiur Rahman',
    'Mohammad Kamruzzaman', 'Dr. Hasanuzzaman Tushar', 'Dr. Md. Nur-E-Alam Siddique', 'Dr. Sharmin Taskin',
    'Jamee Ahmad', 'Hasan Moudud', 'Shaikh Sabbir Ahmed Waliullah', 'Kazi Md. Fahim Ahmed',
    'Dr. Md. Shamim Hossain', 'Dr. Mominul Islam', 'Nayma Iftekhar', 'Kazi Mahmudul Islam',
    'Sunan Islam', 'Taslima Khatun', 'Ershad Ali', 'Dr. Thomas W. Garsombke',
    'Dr. Munir Hassan',
  ],
  ce: [
    'Dr. Md. Monirul Islam', 'Professor Dr. Md. Abdul Halim', 'Dr. Noor Md. Sadiqul Hasan',
    'Professor Dr. Engr. Mohammad Abu Eusuf', 'Dr. Md. Tarekh Rasul', 'Dr. Md. Foisal Haque',
    'Engr. Md. Anisur Rahman', 'Md. Hasibul Hassan',
  ],
  me: [
    'Dr. Dewan Muhammad Nuruzzaman', 'Prof. Engr. Abdul Wadud', 'Prof. Dr. Engr. A. Z. A. Saifullah',
    'Dr. A. K. M. Parvez Iqbal', 'Dr. A. K. M. Foysal Ahmed', 'Dr. Debasish Sarker',
    'Dr. AKM Asif Iqbal', 'Arif Md. Shahed Iqubal', 'Nayem Hossain', 'Dr. Sazzad-Bin-Sharif',
    'Dr. A. K. M. Solayman Hoque', 'Dr. Raza Moshwan', 'Sarfaraz Aziz', 'Muhammad Ali Ayub Towhidi',
    'Md. Shamim Rayhan', 'Dr. Md. Rakibuzzaman', 'Drs. Zahid Ahsan', 'Ishtiaq Moksud',
    'Md. Arafath Rahman Nishat',
  ],
  agr: [
    'Dr. A.J.M. Sirajul Karim', 'Dr. Muhammad Salim', 'Dr. Swapan Kumar Roy', 'Dr. Md. Abdul Karim',
    'Dr. Farjana Sultana', 'Dr. Babul Chandra Sarker', 'Dr. Md. Ferdous Mondal', 'Dr. Md. Shohidullah Miah',
    'Dr. M. A. Sattar', 'Dr. Md. Shafiqul Islam', 'Dr. Ismail Hossain', 'Dr. Mohammad Rezaul Karim',
    'Dr. Shaila Sharmin', 'Dr. Fahim Ahmed', 'Dr. M. Jabed Ali Mirza', 'Dr. Anil Chandra Basak',
    'Dr. Md. Salim Ullah Khan Eusufzai', 'Dr. Shabur Talukder', 'Dr. Syada Nizer Sultana', 'Dr. Abu Yousuf Hossin',
    'Dr. Md. Kamrul Hasan', 'Dr. Abul Khair', 'Dr. Sharmin Akter Chowdhury', 'Dr. Md. Syeeduzzaman Kamal',
    'Dr. Md. Nur A. Alam Siddique', 'Dr. Md. Ashraful Hoque', 'Dr. Md. Sohrab Ali', 'Dr. Sujon Kumar',
    'Dr. Md. Shahin Iqbal',
  ],
  eng: [
    'Abu Taher Mohammad Sirajul Alom', 'Prof. Dr. Md. Momtazur Rahman', 'Wg. Cdr. Kazi Abdul Matin (Retd)',
    'Md. Jashim Uddin', 'Md. Kawsar Uddin', 'Mohammad Sakar Mahmod', 'Ariful Insan Emon',
    'Fawzia Yakub', 'Md. Forhad Hossain', 'Mohammad Alamgir Sikder', 'Sheikh Saifullah Ahmed',
    'Nusrat Farhana', 'Md. Kawser Ahmed', 'Md. Nurul Haque', 'Lulu-Al-Marzan',
    'A. K. M. Aminur Rashid', 'Habeeb Faruk Khan', 'Kazi Imran Hossain', 'Md. Raihan-Bin-Shafiq',
    'Shemonti Hasan', 'Maflufa Faiza Islam', 'Tanha Bentea Zaman', 'Nowshin Tabassum',
    'H. M. Nazmul Alam', 'Farenda Tasneem', 'Md. Zubair Rahman', 'Ms. Nashin Sayara',
    'Firoz Akanda', 'Tasnia Talukder', 'Mr. Raffat Arman Islam', 'Khadizatul Kobra',
    'Ms. Nushat Khan', 'Hasiba Mahmud', 'Ms. Rifat Sultana', 'Dilara Dilshad',
    'SK Sabbir Ahmed',
  ],
};

// Visiting faculty (kept separate from regular faculty)
export const visitingFaculty = [
  'Dr. Fazley Kader Siddiq', 'Dr. James Hanratty', 'Prof. Quamrul H. Mazumder', 'Dr. Tapan Sarker',
  'Dr. Quaiyum Parvez', 'Dr. M. A. Alim', 'Dr. John Richards', 'Dr. Parvez I. Haris',
  'Dr. Afzalur Rahman', 'Prof. Laetitia Van Den Heuvel', 'Dr. Md. Zahidur Rahman', 'Dr. Sharon L. Sheahan',
  'Dr. Mahmood Hassan', 'Dr. Harun Rashid', 'Dr. Amin U. Sarker', 'Prof. Thomas A. Perry',
  'Dr. Mohammed Haq', 'Dr. Abdur Rahim', 'Dr. M. H. Rashid', 'Dr. Hessan A. Quazi',
  'Dr. Brian Donald Smith',
];

// Leadership roles explicitly provided (verified). Stored as `role` on those faculty.
export const facultyRoles = {
  'Prof. Dr. Utpal Kanti Das': 'Professor & Dean/Chair',
  'Dr. Rashedul Islam': 'Associate Professor & Coordinator',
  'Dr. Soumik Nafis Sadeek': 'Assistant Professor & Coordinator (Master’s)',
  'Dr. Abhijit Saha': 'Professor & Coordinator (Master’s)',
  'Md. Alamgir Bhuyan': 'Associate Professor & Director (ICT Center)',
  'Md. Abdul Basit': 'Assistant Professor & Coordinator (OBE)',
  'Anisuzzaman Khan': 'Assistant Professor & Student Adviser',
  'Dr. Mozaffar Alam Chowdhury': 'Dean & Professor',
  'Dr. Hasanuzzaman Tushar': 'Coordinator (BBA)',
  'Dr. Md. Nur-E-Alam Siddique': 'Coordinator (MBA)',
};

export const officialInformation = [
  {
    category: 'Campus',
    title: 'Main Campus',
    body: '4 Embankment Drive Road, Sector-10, Uttara, Dhaka-1230, Bangladesh. Campus size: 20 Bighas (approximately 5.5 acres).',
    source: 'IUBAT',
    source_url: 'https://iubat.edu/',
    status: 'VERIFIED',
  },
  {
    category: 'About',
    title: 'University Identity',
    body: 'International University of Business Agriculture and Technology (IUBAT) — the first non-government university in Bangladesh.',
    source: 'IUBAT',
    source_url: 'https://iubat.edu/',
    status: 'VERIFIED',
  },
  {
    category: 'Research',
    title: 'Miyan Research Institute',
    body: 'Research institute of IUBAT.',
    source: 'IUBAT',
    source_url: 'https://iubat.edu/',
    status: 'VERIFIED',
  },
  {
    category: 'Research',
    title: 'IUBAT Institute of SDG Studies',
    body: 'Institute focused on Sustainable Development Goals studies.',
    source: 'IUBAT',
    source_url: 'https://iubat.edu/',
    status: 'VERIFIED',
  },
  {
    category: 'Contact',
    title: 'Official Website',
    body: 'The official IUBAT website contains authoritative information on admissions, academics, and procedures.',
    source: 'IUBAT',
    source_url: 'https://iubat.edu/',
    status: 'VERIFIED',
  },
];
