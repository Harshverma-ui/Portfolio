// Public portfolio data only. Media paths are relative to assets/work or assets/cert.
const photos=(prefix,count)=>Array.from({length:count},(_,i)=>prefix+'-'+(i+1)+'.jpg');
const projects=[
 {name:'Self Balancing Car',stack:'Raspberry Pi Pico · MicroPython',text:'A two-wheeled vehicle that has to correct its own tilt to stay upright. I used a Raspberry Pi Pico to control the motors. These photos show the chassis, wiring and electronics from different angles.',media:photos('self',7),link:'https://github.com/Harshverma-ui/self-balancing-car'},
 {name:'Tuition Fee Reminder',stack:'Kotlin · Jetpack Compose · Room',text:'An Android app for tuition teachers. Teachers can import a class from Excel, filter students by batch and record fee payments. The app recalculates due dates and schedules daily notifications for pending fees.',media:['tut1.png','tut2.png','tut3.png','tut4.png','tut5.png'],icon:true},
 {name:'Digital Persona AI',stack:'Python · Streamlit · LangChain',text:'A chatbot that answers questions about a professional profile. It processes profile text into a searchable Chroma database, then retrieves relevant passages to give the language model context.',code:'from backend.profile_processor import profile_to_text\nfrom backend.vector_store import create_db\nfrom backend.rag import create_chain\n\nclient = BrightDataClient()',symbol:'AI'},
 {name:'File Integrity Monitor',stack:'Python · PyQt5 · Watchdog',text:'A desktop dashboard that compares files against saved SHA-256 hashes. It monitors changes in real time and keeps an activity log so the user can see which files changed or went missing.',media:['f1.png','f2.png','f3.png','f4.png','f5.png','f6.png','f7.png','f8.png','f9.png'],icon:true},
 {name:'Hand Gesture Control Car',stack:'Robotics · Raspberry Pi Pico · MicroPython',text:'A robotic car controlled by hand movements. The build connects the gesture sensor, wireless modules and motor controller so a change in hand position can steer the car.',media:photos('hand',5)},
 {name:'InternPilot',stack:'Python · Playwright',text:'An internship search assistant that brings listings from different job platforms into a single shortlist. It filters by stipend and supports a guided application process where the applicant confirms submission.',symbol:'IP',code:'SHORTLIST_HTML_PATH = Path(__file__).parent / "shortlist.html"\n\ndef build_shortlist_html(full_pipeline_results, shortlist_only_results):'},
 {name:'Password Strength Checker',stack:'Python · PyQt5',text:'A desktop tool that checks a password against strength criteria as the user types. It displays estimated entropy and cracking time alongside the individual checks.',media:['p1.png','p2.png','p3.png','p4.png'],icon:true},
 {name:'Home Automation System',stack:'Arduino · C++ · Bluetooth',text:'I connected an Arduino and an HC-05 Bluetooth module to a relay to control an appliance from a phone. The circuit diagrams, hardware photo and two videos document the build and the light switching on and off.',media:['ph-3.jpg','ph-1.png','ph-2.jpg','video-1.mp4','video-2.mp4']},
 {name:'ShadowScan',stack:'Python · PyQt6 · asyncio',text:'A desktop port scanner with presets, live results and report export. The interface organizes the results by port, service and banner and saves reports in text or JSON format.',media:['Portlogo.png'],icon:true},
 {name:'Threat Intelligence Dashboard',stack:'Python · Beautiful Soup · SQLite',text:'A searchable collection of security advisories. The app reads CISA advisories, extracts indicators and looks up CVE details through NVD. A local database supports filtering by severity.',media:['Simplelogo.png','w1.png'],icon:true}
];
const skills=[
 ['Python','Desktop tools','I use Python for interfaces and automation, from a file monitor in PyQt to internship searches with Playwright.',3],
 ['HTML','Page structure','I structure web pages with headings, links and forms. InternPilot also uses HTML to present its shortlist of internships.',5],
 ['CSS','Layout & motion','I use CSS to build responsive layouts and animate elements. The book you just opened uses perspective and a hinged cover.'],
 ['JavaScript','Interaction','I use JavaScript to connect browser events to what you see on screen, including the spinning gyroscope and draggable project gallery.'],
 ['C / C++','Hardware control','In my home automation system, C++ runs on an Arduino and controls a relay in response to Bluetooth commands.',7],
 ['MicroPython','Robotics','I used MicroPython on a Raspberry Pi Pico to control a balancing car and a gesture-driven vehicle.',4],
 ['Kotlin','Android apps','I built a tuition fee tracker with Jetpack Compose screens, Room storage and scheduled reminders.',1],
 ['Arduino','Electronics','I work with physical inputs and outputs. My Bluetooth home automation project connects a phone to a real appliance.',7]
];
// Filename, title, description
const certificates=[
 ['internship-certificate.pdf','Full Stack Web Development','Six-week online internship with CODTECH IT Solutions.'],
 ['Foundation-DSA.pdf','Data Structures','LinkedIn Learning · Programming Foundations. Covers data structures and Python.'],
 ['foundation-oops.pdf','Object-Oriented Design','LinkedIn Learning · Programming Foundations. Covers software design patterns and object-oriented programming.'],
 ['c++-certificate.pdf','Programming Using C++','Infosys Springboard · Course completed on 6 September 2025.'],
 ['arduino-certificate.pdf','Hands-On Arduino','Udemy · Nine hours of Arduino coursework with Dr. Umesh Dutta.'],
 ['3d.pdf','3D Printing','Infosys Springboard · Course completed on 22 April 2025.'],
 ['tableau-certificate.pdf','Introduction to Tableau','Udemy · Introductory data visualization course with Dr. Umesh Dutta.'],
 ['sixsigma-certificate.pdf','Six Sigma White Belt','White Belt certification in Six Sigma, awarded on 28 March 2025.'],
 ['Ai-aware.png','AI Aware','AI For All · Certificate of participation for completing the AI Aware stage.'],
 ['Ai-appriciate.png','AI Appreciate','AI For All · Certificate of participation for completing the AI Appreciate stage.']
];
const contacts=[
 ['GitHub','https://github.com/Harshverma-ui','<path fill="currentColor" stroke="none" d="M12 1a11 11 0 0 0-3.5 21.4c.55.1.75-.24.75-.53v-2c-3 .67-3.67-1.3-3.67-1.3-.5-1.28-1.23-1.62-1.23-1.62-1-.69.08-.67.08-.67 1.1.08 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.2.92.1-.71.39-1.2.7-1.48-2.45-.28-5.02-1.22-5.02-5.45 0-1.2.43-2.2 1.14-2.96-.12-.28-.5-1.4.1-2.92 0 0 .93-.3 3.03 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.61 1.52.23 2.64.11 2.92.71.76 1.14 1.76 1.14 2.96 0 4.24-2.58 5.17-5.04 5.45.4.34.75 1.01.75 2.04v2.97c0 .3.2.64.76.53A11 11 0 0 0 12 1"/>'],
 ['Email','mailto:harsh19verma1987@gmail.com','<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M3 6l9 7 9-7"/>'],
 ['LinkedIn','https://www.linkedin.com/in/harsh-verma-2076a034a/','<rect x="2" y="2" width="20" height="20" rx="2"/><path stroke-width="2.7" d="M7 10v8m4 0v-8m0 4q0-4 3.5-4T18 14v4"/><circle cx="7" cy="6.5" r=".6"/>'],
 ['Phone','tel:+917982377124','<path d="M5 2h4l2 6-3 2a16 16 0 0 0 6 6l2-3 6 2v4q0 3-4 3C10 21 3 14 2 6q0-4 3-4Z"/>']
];
