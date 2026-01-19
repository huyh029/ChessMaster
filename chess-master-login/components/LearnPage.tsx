
import React, { useState, useEffect } from 'react';
import Layout from './Layout';

type ViewState = 'login' | 'game' | 'active-game' | 'profile' | 'settings' | 'leaderboard' | 'match-history' | 'notifications' | 'new-match' | 'analysis' | 'learn' | 'puzzles' | 'broadcast' | 'watch';

interface LearnPageProps {
  onNavigate: (view: ViewState) => void;
  currentView: ViewState;
}

// Mock Data for Courses - Categorized for Basic Movements, Special Moves, and Game Endings
const COURSE_CATEGORIES = [
  { id: 'basics', name: 'Piece Movements', icon: 'school', color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  { id: 'special', name: 'Special Moves', icon: 'star', color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
  { id: 'checkmate', name: 'Win & Draw', icon: 'flag', color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
];

const COURSES = [
  // Basics
  {
    id: 101,
    title: "The Pawn",
    category: "basics",
    difficulty: "Essential",
    duration: "3 min",
    progress: 0,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCLlRaCaKhPf_MvWYYiHzyTyLRv2l9sRCw8yTbeIIeWHH5oVhu5KuRcWBqmGQ4O5y6MMQPi3S_uZUCpheiabffWVgnw4uhVIN0VOFczlagGGW3_LxyXFbGN_IWzGkyuPJ6Ps6hHWmlRlLskVs_2jsRJo83doa2NmfdFXNZQqBxvE2orTfRp7jWODfUkQjxZ6AtNO9xYyLANjJ9b9cgG96nA6uKv2rkbnMiRF8lmSRwshDnP_t7e5sTpe3h_VmXaxs76x7mkD0Ua4y3N"
  },
  {
    id: 102,
    title: "The Rook",
    category: "basics",
    difficulty: "Easy",
    duration: "3 min",
    progress: 0,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDTr9Fbhe_dvJyayrR9DGn5ovLblrAJ-3aWtfzMLgLJgzVcJsIDRQLrG1ObeVw0iPIB144xym1usUJL0DSYgScjPFZi_TuZUVexq98j-61R2tw9AVsTWd1uqMpyeWPnczRFjoZKmMDf40rUUE98SRPUJQH0a3GbM5JbuysAwZLFicCDqjrasVmOhdy-kPb3Zz8pI8dQuU8OQ9qtC_emquJ2E7hgQcmuwpy3Gs8UjhvyFEhNlUN8fxyh2Df6GAoKoj_u-ExNVM-aAltk"
  },
  {
    id: 103,
    title: "The Bishop",
    category: "basics",
    difficulty: "Easy",
    duration: "3 min",
    progress: 0,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAFhyFBlIBnxd04G6ye_YEAQOuKgUm09zatFrcxdiv5QaDpyag8vrGAXGJcKG5nDYzkd3TK7TCZdsnlGIfgjzj3D5zmcENbrZZQ1U3hpNpWbD1RAu4mJWFmGFLGxvg3iC6t9T9CemUBMTLsPS06gJ_l8X1z-N4_aZZ_L4U7UA3OGxM3tg8WgfjQaTKIC4RaZemranf4IlLxavksOiAITG4U4CXcd246h9w8Ke1LzoP7ge3efTDJ3HIA88U5BOu-B2wJn3fQyT-nh5gJ"
  },
  {
    id: 104,
    title: "The Knight",
    category: "basics",
    difficulty: "Medium",
    duration: "5 min",
    progress: 40,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCYTFqsCzd_4TtM-p6pZn14rFHe2CDjmSgTusnX63Agu8NpHc8LHJ8GgzBEuThbGwoyIX-R5WrAbDuOde5odBnL0OQValQNAryEt7NOcF1pg_kIfgR1jJBjEvVIEeP9LjhfRAKyaCtTgU-4hOIusxs3Z8M0UyQIQbA5gLnz6p1AWujDPNWv5pWNLc6grhHmfZMJgoygpVkMkb1A4fZAMEV8KzUZ85rCKK9XP6SGcbaMd-ed12-VRg-ukJ_AmCSuAbePVTIqtVppKxUV"
  },
  {
    id: 105,
    title: "The Queen",
    category: "basics",
    difficulty: "Easy",
    duration: "4 min",
    progress: 0,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDIQMRNZkbfp8K9oPrcatc-e49nHJtbTUULbR7a3vTaa5pL2frVN6qzR4lXeoKqTm7tA2jDDQhWCR2QnFI0_1JXfQbPDBM72rL02WQtEq3u_ho2vpjqynNMsXxgt9Xe2UnWCPZPLe3lp-UBuP66rP7bSWPvp4GVIfDvbHn5NeVFXwpxfduHCCYjepSVXmG7XocKZWd3LOfg4M33G40vC2AIcQseuATrh8z3UyKTZFcJebIpruF00aLKHvjiS_gMcSKcxy3t_QjXPRg9"
  },
  {
    id: 106,
    title: "The King",
    category: "basics",
    difficulty: "Essential",
    duration: "3 min",
    progress: 0,
    locked: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDlafFZfxWgVzoiHg3HEvL7roi71sUy0JMRe9vDTjPybll4jqeT84xG2426StaBz8kIV8YnEFchPJPjM0J3zct_AmDVlIjeY3ZABFw12SjB8i1XCMxgFbEJ07BeP6n0IUoXINCOCtoWotJayB5AvhoAtWOhw4Amj3-wlULavhlvjHZ-T3UleT3GfFepKBoTPd32_qEDcFbdq1mficzD3Yq1lTHJRZ1sQ9ndPrhC_qFtB69PfNIEeumU_anN5hz_yQmfQ9Fq1pdOEQkH"
  },
  // Special Moves
  {
    id: 201,
    title: "Castling",
    category: "special",
    difficulty: "Important",
    duration: "5 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?q=80&w=2671&auto=format&fit=crop"
  },
  {
    id: 202,
    title: "Pawn Promotion",
    category: "special",
    difficulty: "Fun",
    duration: "4 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1586165368502-1bad197a6461?q=80&w=2658&auto=format&fit=crop"
  },
  {
    id: 203,
    title: "En Passant",
    category: "special",
    difficulty: "Tricky",
    duration: "5 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1523875194681-bedd468c58bf?q=80&w=2671&auto=format&fit=crop"
  },
  // Checkmate & Draw
  {
    id: 301,
    title: "Checkmate",
    category: "checkmate",
    difficulty: "Essential",
    duration: "5 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1580541832626-2a7131ee809f?q=80&w=2670&auto=format&fit=crop"
  },
  {
    id: 302,
    title: "Stalemate",
    category: "checkmate",
    difficulty: "Tricky",
    duration: "4 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1611195974226-a6a9be9dd763?q=80&w=2574&auto=format&fit=crop"
  },
  {
    id: 303,
    title: "Other Draws",
    category: "checkmate",
    difficulty: "Important",
    duration: "3 min",
    progress: 0,
    locked: false,
    image: "https://images.unsplash.com/photo-1599839575945-a9e5af0c3fa5?q=80&w=2669&auto=format&fit=crop"
  }
];

// Content for each lesson
const LESSON_DATA: Record<number, {
  title: string;
  subtitle: string;
  description: React.ReactNode;
  pieces: Record<string, { type: string, color: 'w' | 'b' }>;
  highlights: string[];
  lessonIndex: number;
  totalLessons: number;
  nextLesson: string;
  objectives: { text: string; completed?: boolean }[];
}> = {
  // ... Basics ...
  101: {
    title: "The Pawn",
    subtitle: "Soldiers of the Board",
    description: (
      <>
        Pawns move <span className="font-bold text-[#1152d4] dark:text-white">forward one square</span> at a time.
        <br /><br />
        <strong>Special Rule:</strong> On their very first move, they can choose to move <span className="font-bold text-[#1152d4] dark:text-white">two squares</span> forward.
        <br /><br />
        <strong>Capturing:</strong> Pawns capture diagonally forward one square (they cannot capture straight ahead).
      </>
    ),
    pieces: {
      'e2': { type: 'p', color: 'w' },
      'd3': { type: 'p', color: 'b' }, 
    },
    highlights: ['e3', 'e4', 'd3'],
    lessonIndex: 1,
    totalLessons: 6,
    nextLesson: "The Rook",
    objectives: [
      { text: "Move forward 1 square", completed: false },
      { text: "Move forward 2 squares (start)", completed: false },
      { text: "Capture diagonally", completed: false },
    ]
  },
  102: {
    title: "The Rook",
    subtitle: "The Castle Tower",
    description: (
      <>
        The Rook moves in <span className="font-bold text-[#1152d4] dark:text-white">straight lines</span> vertically or horizontally.
        <br /><br />
        It can move as many squares as it likes, as long as it is not blocked by another piece. It cannot jump over pieces.
      </>
    ),
    pieces: {
      'd4': { type: 'r', color: 'w' },
    },
    highlights: [
      'd1','d2','d3','d5','d6','d7','d8',
      'a4','b4','c4','e4','f4','g4','h4'
    ],
    lessonIndex: 2,
    totalLessons: 6,
    nextLesson: "The Bishop",
    objectives: [
      { text: "Move along a file (vertical)", completed: false },
      { text: "Move along a rank (horizontal)", completed: false },
      { text: "Do not jump over pieces", completed: false },
    ]
  },
  103: {
    title: "The Bishop",
    subtitle: "The Diagonal Sniper",
    description: (
      <>
        The Bishop moves in <span className="font-bold text-[#1152d4] dark:text-white">straight diagonal lines</span>.
        <br /><br />
        A bishop always stays on the same color squares it started on (light-squared bishop or dark-squared bishop). It cannot jump over pieces.
      </>
    ),
    pieces: {
      'd4': { type: 'b', color: 'w' },
    },
    highlights: [
      'a1','b2','c3','e5','f6','g7','h8',
      'a7','b6','c5','e3','f2','g1'
    ],
    lessonIndex: 3,
    totalLessons: 6,
    nextLesson: "The Knight",
    objectives: [
      { text: "Move diagonally", completed: false },
      { text: "Stay on same color", completed: false },
      { text: "Control long diagonals", completed: false },
    ]
  },
  104: {
    title: "The Knight",
    subtitle: "The Jumper",
    description: (
      <>
        The Knight moves in an <span className="font-bold text-[#1152d4] dark:text-white">"L" shape</span>: two squares in one direction, then one square to the side.
        <br /><br />
        <strong>Unique Ability:</strong> The Knight is the <em>only</em> piece that can <span className="font-bold text-[#1152d4] dark:text-white">jump over</span> other pieces.
      </>
    ),
    pieces: {
      'e4': { type: 'n', color: 'w' },
      'd5': { type: 'p', color: 'b' }, 'e5': { type: 'p', color: 'b' }, 'f5': { type: 'p', color: 'b' },
      'd4': { type: 'p', color: 'b' }, 'f4': { type: 'p', color: 'b' },
      'd3': { type: 'p', color: 'b' }, 'e3': { type: 'p', color: 'b' }, 'f3': { type: 'p', color: 'b' },
    },
    highlights: ['c5', 'd6', 'f6', 'g5', 'g3', 'f2', 'd2', 'c3'],
    lessonIndex: 4,
    totalLessons: 6,
    nextLesson: "The Queen",
    objectives: [
      { text: "Identify the 'L' shape", completed: true },
      { text: "Jump over obstacles", completed: false },
      { text: "Land on opposite color", completed: false },
    ]
  },
  105: {
    title: "The Queen",
    subtitle: "The Most Powerful Piece",
    description: (
      <>
        The Queen combines the power of the Rook and the Bishop.
        <br /><br />
        She can move <span className="font-bold text-[#1152d4] dark:text-white">horizontally, vertically, or diagonally</span> as far as she wants. She cannot jump over pieces.
      </>
    ),
    pieces: {
      'd4': { type: 'q', color: 'w' },
    },
    highlights: [
      'd1','d2','d3','d5','d6','d7','d8',
      'a4','b4','c4','e4','f4','g4','h4',
      'a1','b2','c3','e5','f6','g7','h8',
      'a7','b6','c5','e3','f2','g1'
    ],
    lessonIndex: 5,
    totalLessons: 6,
    nextLesson: "The King",
    objectives: [
      { text: "Move like a Rook", completed: false },
      { text: "Move like a Bishop", completed: false },
      { text: "Dominate the board", completed: false },
    ]
  },
  106: {
    title: "The King",
    subtitle: "Protect the Crown",
    description: (
      <>
        The King is the most important piece, but moves slowly.
        <br /><br />
        He can move <span className="font-bold text-[#1152d4] dark:text-white">one square in any direction</span> (horizontal, vertical, or diagonal). If the King is checkmated, the game is lost.
      </>
    ),
    pieces: {
      'e4': { type: 'k', color: 'w' },
    },
    highlights: ['d3','d4','d5','e3','e5','f3','f4','f5'],
    lessonIndex: 6,
    totalLessons: 6,
    nextLesson: "Castling",
    objectives: [
      { text: "Move 1 square any direction", completed: false },
      { text: "Never move into check", completed: false },
      { text: "Protect the King", completed: false },
    ]
  },
  // ... Special Moves ...
  201: {
    title: "Castling",
    subtitle: "Safety for the King",
    description: (
      <>
        Castling is a special defensive move involving the King and a Rook. The King moves <strong>two squares</strong> towards the Rook, and the Rook hops over to the square next to the King.
        <br /><br />
        <strong>Conditions:</strong>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>First move for both King and Rook.</li>
          <li>Path must be clear.</li>
          <li>Cannot castle out of, through, or into check.</li>
        </ul>
      </>
    ),
    pieces: {
      'e1': { type: 'k', color: 'w' },
      'h1': { type: 'r', color: 'w' },
      'a1': { type: 'r', color: 'w' },
      'e8': { type: 'k', color: 'b' },
    },
    highlights: ['g1', 'c1'],
    lessonIndex: 1,
    totalLessons: 3,
    nextLesson: "Pawn Promotion",
    objectives: [
      { text: "Move King 2 squares towards Rook", completed: false },
      { text: "Castle Kingside (Short)", completed: false },
      { text: "Castle Queenside (Long)", completed: false },
    ]
  },
  202: {
    title: "Pawn Promotion",
    subtitle: "The Ultimate Reward",
    description: (
      <>
        When a Pawn advances all the way to the <strong>opposite side of the board</strong> (8th rank), it is promoted!
        <br /><br />
        You must exchange it for a Queen, Rook, Bishop, or Knight. A Queen is usually the best choice.
      </>
    ),
    pieces: {
      'a7': { type: 'p', color: 'w' },
      'h2': { type: 'p', color: 'b' }, 
      'e1': { type: 'k', color: 'w' },
      'e8': { type: 'k', color: 'b' }
    },
    highlights: ['a8'],
    lessonIndex: 2,
    totalLessons: 3,
    nextLesson: "En Passant",
    objectives: [
      { text: "Reach the final rank", completed: false },
      { text: "Select a new piece", completed: false },
      { text: "Transform into a Queen", completed: false },
    ]
  },
  203: {
    title: "En Passant",
    subtitle: "The Tricky Capture",
    description: (
      <>
        "En Passant" (French for 'in passing') occurs when an enemy pawn moves <strong>two squares</strong> forward and lands adjacent to your pawn.
        <br /><br />
        You can capture it as if it had only moved one square. This must be done <em>immediately</em> on the next turn.
      </>
    ),
    pieces: {
      'e5': { type: 'p', color: 'w' },
      'd5': { type: 'p', color: 'b' },
    },
    highlights: ['d6'],
    lessonIndex: 3,
    totalLessons: 3,
    nextLesson: "Checkmate",
    objectives: [
      { text: "Enemy moves pawn 2 squares", completed: true },
      { text: "Your pawn is adjacent", completed: true },
      { text: "Capture diagonally behind", completed: false },
    ]
  },
  // ... Win & Draw ...
  301: {
    title: "Checkmate",
    subtitle: "Winning the Game",
    description: (
      <>
        <strong>Checkmate</strong> is the primary goal of chess. It happens when:
        <ul className="list-decimal pl-5 mt-2 space-y-1">
          <li>The King is in <strong>check</strong> (under attack).</li>
          <li>The King has <strong>no legal moves</strong> to escape.</li>
          <li>No other piece can block the check or capture the attacker.</li>
        </ul>
        <br />
        If you checkmate your opponent, you win instantly!
      </>
    ),
    pieces: {
      'a8': { type: 'k', color: 'b' }, // Black King trapped in corner
      'b7': { type: 'q', color: 'w' }, // White Queen delivering mate
      'c6': { type: 'k', color: 'w' }, // White King supporting Queen
    },
    highlights: ['a8', 'b7'], // Highlight the interaction
    lessonIndex: 1,
    totalLessons: 3,
    nextLesson: "Stalemate",
    objectives: [
      { text: "Attack the King (Check)", completed: true },
      { text: "Cut off escape routes", completed: true },
      { text: "Ensure no defense is possible", completed: true },
    ]
  },
  302: {
    title: "Stalemate",
    subtitle: "A Draw (Tie)",
    description: (
      <>
        <strong>Stalemate</strong> happens when a player:
        <ul className="list-decimal pl-5 mt-2 space-y-1">
          <li>Is <strong>NOT</strong> in check.</li>
          <li>Has <strong>NO legal moves</strong> with any piece.</li>
        </ul>
        <br />
        The game ends immediately in a <strong>Draw</strong> (Tie). This is a common way to save a game when you are losing!
      </>
    ),
    pieces: {
      'h8': { type: 'k', color: 'b' }, // Black King in corner
      'f7': { type: 'q', color: 'w' }, // White Queen traps King but doesn't check
      'g6': { type: 'k', color: 'w' }, // White King supports
    },
    highlights: ['h8'], // King has no moves
    lessonIndex: 2,
    totalLessons: 3,
    nextLesson: "Other Draws",
    objectives: [
      { text: "King is NOT in check", completed: true },
      { text: "King has no squares to move", completed: true },
      { text: "Game ends in a Tie", completed: true },
    ]
  },
  303: {
    title: "Other Draws",
    subtitle: "Peaceful Conclusions",
    description: (
      <>
        Besides Stalemate, a game can end in a draw by:
        <ul className="list-disc pl-5 mt-2 space-y-1">
          <li><strong>Insufficient Material:</strong> Not enough pieces to force a checkmate (e.g., King vs. King).</li>
          <li><strong>Repetition:</strong> The exact same position occurs 3 times.</li>
          <li><strong>50-Move Rule:</strong> 50 moves pass without a pawn move or capture.</li>
          <li><strong>Agreement:</strong> Both players agree to a draw.</li>
        </ul>
      </>
    ),
    pieces: {
      'e4': { type: 'k', color: 'w' },
      'e6': { type: 'k', color: 'b' },
    },
    highlights: [],
    lessonIndex: 3,
    totalLessons: 3,
    nextLesson: "Practice Game",
    objectives: [
      { text: "Recognize insufficient material", completed: false },
      { text: "Understand repetition rules", completed: false },
      { text: "Know when to offer a draw", completed: false },
    ]
  }
};

const LearnPage: React.FC<LearnPageProps> = ({ onNavigate, currentView }) => {
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Interactive State
  const [currentPieces, setCurrentPieces] = useState<Record<string, { type: string, color: 'w' | 'b' }>>({});
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [hintActive, setHintActive] = useState<boolean>(false);

  // Initialize Lesson Data
  useEffect(() => {
    if (activeLessonId) {
      const lesson = LESSON_DATA[activeLessonId] || LESSON_DATA[101];
      setCurrentPieces({ ...lesson.pieces });
      setSelectedSquare(null);
      setHintActive(false);
    }
  }, [activeLessonId]);

  // Handle Square Click
  const handleSquareClick = (squareId: string) => {
    if (!activeLessonId) return;
    const lesson = LESSON_DATA[activeLessonId];
    const piece = currentPieces[squareId];

    // If clicking a piece
    if (piece) {
      if (piece.color === 'w') { // Only interact with white pieces for lessons
        setSelectedSquare(squareId);
      }
      return;
    }

    // If clicking a destination square (highlighted)
    // IMPORTANT: Allow move if it is in highlights AND (piece selected OR hint active to guide)
    if (selectedSquare && lesson.highlights.includes(squareId)) {
        // Move the piece
        const movingPiece = currentPieces[selectedSquare];
        const newPieces = { ...currentPieces };
        delete newPieces[selectedSquare];
        newPieces[squareId] = movingPiece;
        setCurrentPieces(newPieces);
        setSelectedSquare(null);
        setHintActive(false);
        // Special logic for En Passant visual removal (simplistic)
        if (activeLessonId === 203 && squareId === 'd6') {
             delete newPieces['d5']; // Remove the captured pawn
             setCurrentPieces({...newPieces});
        }
    } else {
        setSelectedSquare(null);
    }
  };

  // Practice Move / Auto-Play
  const handlePracticeMove = () => {
    if (!activeLessonId) return;
    const lesson = LESSON_DATA[activeLessonId];
    // Reset first
    setCurrentPieces({ ...lesson.pieces });
    setSelectedSquare(null);
    
    // Find a white piece to move
    const whitePieceSquare = Object.keys(lesson.pieces).find(key => lesson.pieces[key].color === 'w');
    const targetSquare = lesson.highlights[0]; // Simple logic: pick first highlight

    if (whitePieceSquare && targetSquare) {
        // Delay to show start, then move
        setSelectedSquare(whitePieceSquare); // Select
        setTimeout(() => {
            const movingPiece = lesson.pieces[whitePieceSquare];
            const newPieces = { ...lesson.pieces };
            delete newPieces[whitePieceSquare];
            newPieces[targetSquare] = movingPiece;
            // Handle en passant removal for demo
            if (activeLessonId === 203 && targetSquare === 'd6') delete newPieces['d5'];
            
            setCurrentPieces(newPieces);
            setSelectedSquare(null);
            
            // Reset after 1.5s
            setTimeout(() => {
                setCurrentPieces({ ...lesson.pieces });
            }, 1500);
        }, 500);
    }
  };

  // Show Hint
  const handleShowHint = () => {
    setHintActive(true);
    setTimeout(() => setHintActive(false), 2000); // Flash for 2 seconds
  };

  // --- CATALOG VIEW ---
  if (!activeLessonId) {
    // Filter courses based on selection if needed, currently showing all grouped
    const displayedCourses = selectedCategory === 'all' 
      ? COURSES 
      : COURSES.filter(c => c.category === selectedCategory);

    return (
      <Layout currentView={currentView} onNavigate={onNavigate}>
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full flex flex-col gap-8">
            
            {/* Hero Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">Chess Academy</h1>
                <p className="text-slate-500 dark:text-[#9da6b9] mt-2 text-base">Master the game from the basics to grandmaster strategies.</p>
              </div>
              <div className="flex items-center gap-3 bg-white dark:bg-[#1e232e] p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="px-4 py-2 border-r border-slate-200 dark:border-slate-700">
                  <span className="block text-xs text-slate-500 uppercase font-bold tracking-wider">Completed</span>
                  <span className="text-xl font-black text-[#1152d4]">0</span>
                </div>
                <div className="px-4 py-2">
                  <span className="block text-xs text-slate-500 uppercase font-bold tracking-wider">XP Earned</span>
                  <span className="text-xl font-black text-green-500">0</span>
                </div>
              </div>
            </div>

            {/* Categories */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {COURSE_CATEGORIES.map((cat) => (
                <button 
                  key={cat.id} 
                  onClick={() => setSelectedCategory(selectedCategory === cat.id ? 'all' : cat.id)}
                  className={`flex flex-col items-center justify-center gap-2 p-6 rounded-xl border transition-all hover:scale-105 hover:shadow-lg bg-white dark:bg-[#1e232e] dark:hover:bg-[#252b38] ${selectedCategory === cat.id ? 'ring-2 ring-[#1152d4] border-transparent' : cat.border} group`}
                >
                  <div className={`p-3 rounded-full ${cat.bg} ${cat.color} mb-1 group-hover:scale-110 transition-transform`}>
                    <span className="material-symbols-outlined text-2xl">{cat.icon}</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white">{cat.name}</span>
                </button>
              ))}
            </div>

            {/* Continue Learning */}
            <div className="flex flex-col gap-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-[#1152d4]">play_circle</span>
                Start Learning
              </h2>
              <div className="bg-gradient-to-r from-[#1152d4] to-indigo-600 rounded-2xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 md:gap-10">
                  <div className="size-20 md:size-24 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30">
                    <span className="material-symbols-outlined text-4xl md:text-5xl">school</span>
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <div className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-bold mb-2 border border-white/20">BASICS</div>
                    <h3 className="text-2xl md:text-3xl font-bold mb-2">The Pawn</h3>
                    <p className="text-blue-100 mb-4 max-w-xl">Learn how the humble pawn moves, captures, and promotes.</p>
                    <div className="w-full max-w-md bg-black/20 rounded-full h-2 mb-1">
                      <div className="bg-green-400 h-2 rounded-full" style={{ width: '0%' }}></div>
                    </div>
                    <span className="text-xs text-blue-200">Not started</span>
                  </div>
                  <button 
                    onClick={() => setActiveLessonId(101)}
                    className="px-8 py-3 bg-white text-[#1152d4] font-bold rounded-xl hover:bg-blue-50 transition-colors shadow-lg active:scale-95 whitespace-nowrap"
                  >
                    Start Lesson
                  </button>
                </div>
              </div>
            </div>

            {/* Courses Grid */}
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-end">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {selectedCategory === 'all' ? 'All Lessons' : COURSE_CATEGORIES.find(c => c.id === selectedCategory)?.name}
                </h2>
                {selectedCategory !== 'all' && (
                  <button onClick={() => setSelectedCategory('all')} className="text-sm font-medium text-[#1152d4] hover:underline">Show All</button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedCourses.map((course) => (
                  <div key={course.id} className="group bg-white dark:bg-[#1e232e] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-[#1152d4]/50 transition-all hover:shadow-lg flex flex-col">
                    <div className="relative h-40 overflow-hidden cursor-pointer" onClick={() => !course.locked && setActiveLessonId(course.id)}>
                      <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110" style={{ backgroundImage: `url("${course.image}")` }}></div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                      <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide bg-black/50 text-white backdrop-blur-sm`}>
                          {course.difficulty}
                        </span>
                        {course.locked && (
                          <div className="size-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white/80">
                            <span className="material-symbols-outlined text-sm">lock</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 
                        className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-[#1152d4] transition-colors cursor-pointer"
                        onClick={() => !course.locked && setActiveLessonId(course.id)}
                      >
                        {course.title}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">category</span> {COURSE_CATEGORIES.find(c => c.id === course.category)?.name}</span>
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">schedule</span> {course.duration}</span>
                      </div>
                      <div className="mt-auto">
                        {course.progress > 0 ? (
                          <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-green-500 h-full rounded-full" style={{ width: `${course.progress}%` }}></div>
                          </div>
                        ) : (
                          <button 
                            disabled={course.locked} 
                            onClick={() => setActiveLessonId(course.id)}
                            className={`w-full py-2 rounded-lg text-sm font-bold border transition-colors ${course.locked ? 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed' : 'border-slate-200 dark:border-slate-700 hover:border-[#1152d4] hover:text-[#1152d4] text-slate-700 dark:text-slate-300'}`}
                          >
                            {course.locked ? 'Locked' : 'Start Course'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </main>
      </Layout>
    );
  }

  // --- LESSON VIEW ---
  const activeLesson = LESSON_DATA[activeLessonId] || LESSON_DATA[101]; 
  const rows = [8, 7, 6, 5, 4, 3, 2, 1];
  const cols = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  
  return (
    <Layout currentView={currentView} onNavigate={onNavigate}>
      <main className="flex-1 flex flex-col items-center py-6 px-4 md:px-8 lg:px-12 overflow-y-auto">
        <div className="w-full max-w-[1440px] flex flex-col gap-6">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center gap-2 px-1">
            <button onClick={() => onNavigate('game')} className="text-slate-500 dark:text-[#9da6b9] text-sm font-medium hover:text-[#1152d4] transition-colors">Home</button>
            <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
            <button onClick={() => setActiveLessonId(null)} className="text-slate-500 dark:text-[#9da6b9] text-sm font-medium hover:text-[#1152d4] transition-colors">Academy</button>
            <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
            <button className="text-slate-500 dark:text-[#9da6b9] text-sm font-medium hover:text-[#1152d4] transition-colors">Lesson</button>
            <span className="material-symbols-outlined text-[16px] text-slate-400">chevron_right</span>
            <span className="text-slate-900 dark:text-white text-sm font-medium">{activeLesson.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Content (Lesson) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              
              {/* Lesson Header */}
              <div className="flex flex-col gap-3 rounded-xl bg-white dark:bg-[#1e232e] p-4 shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setActiveLessonId(null)}
                      className="flex h-12 w-12 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-[#282e39] text-slate-500 dark:text-slate-400 transition-colors"
                    >
                      <span className="material-symbols-outlined text-2xl">arrow_back</span>
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{activeLesson.title}</h3>
                        <span className="rounded bg-slate-100 dark:bg-[#282e39] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#9da6b9]">{activeLesson.subtitle}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-[#9da6b9]">Lesson {activeLesson.lessonIndex} of {activeLesson.totalLessons} • 5 mins</p>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <span className="text-xs font-medium text-slate-500 dark:text-[#9da6b9]">Unit Progress</span>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-32 h-2 bg-slate-100 dark:bg-[#282e39] rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 w-[0%] rounded-full" style={{ width: `${(activeLesson.lessonIndex - 1) / activeLesson.totalLessons * 100}%` }}></div>
                      </div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{Math.round((activeLesson.lessonIndex - 1) / activeLesson.totalLessons * 100)}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Board Area */}
              <div className="relative w-full aspect-square max-w-[650px] mx-auto bg-[#282e39] rounded-lg p-2 shadow-xl flex flex-col md:flex-row gap-2">
                <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded overflow-hidden relative select-none">
                  {rows.map((row, rowIndex) => 
                    cols.map((col, colIndex) => {
                      const squareId = `${col}${row}`;
                      const isLight = (rowIndex + colIndex) % 2 === 0;
                      const piece = currentPieces[squareId];
                      const isLessonTarget = activeLesson.highlights.includes(squareId);
                      // Hint logic: Show if it's a target square AND (Piece is selected OR User asked for hint)
                      const isHighlight = isLessonTarget && (selectedSquare !== null || hintActive);
                      const isSelected = selectedSquare === squareId;
                      // Determine if we should show a hint effect on this piece (it's white, it's the lesson piece)
                      const isHintPiece = hintActive && piece && piece.color === 'w';

                      return (
                        <div 
                          key={squareId} 
                          onClick={() => handleSquareClick(squareId)}
                          className={`
                            flex items-center justify-center relative cursor-pointer
                            ${isLight ? 'square-light' : 'square-dark'}
                            ${isSelected ? 'bg-yellow-200/60 ring-inset ring-4 ring-yellow-400/50' : ''}
                          `}
                        >
                          {/* Rank/File Labels */}
                          {colIndex === 0 && (
                            <span className={`absolute top-0.5 left-1 text-[10px] font-bold opacity-50 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{row}</span>
                          )}
                          {rowIndex === 7 && (
                            <span className={`absolute bottom-0 right-1 text-[10px] font-bold opacity-50 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{col}</span>
                          )}

                          {/* Highlight Dot (Move Indicator) - Updated Logic & Size */}
                          {isHighlight && (
                            <div className={`absolute z-0 ${currentPieces[squareId] ? 'ring-4 ring-[#14532d]/50 w-[85%] h-[85%] rounded-full' : 'bg-[#14532d]/50 w-[18%] h-[18%] rounded-full'} ${isSelected ? 'opacity-50' : ''}`}></div>
                          )}

                          {/* Piece - Centered with Transform */}
                          {piece && (
                            <div className={`${isHintPiece ? 'animate-pulse scale-110 drop-shadow-[0_0_15px_rgba(250,204,21,0.8)]' : ''} transition-all duration-300 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10`}>
                                <Piece type={piece.type} color={piece.color} size="large" isGhost={false} />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Lesson Instructions */}
              <div className="flex flex-col gap-4 rounded-xl bg-white dark:bg-[#1e232e] p-5 shadow-sm border border-slate-200 dark:border-slate-800">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{activeLesson.subtitle}</h4>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm mb-4">
                      {activeLesson.description}
                    </p>
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-100 dark:border-blue-900/30 flex gap-3">
                      <span className="material-symbols-outlined text-[#1152d4] text-xl mt-0.5">info</span>
                      <p className="text-sm text-slate-700 dark:text-blue-100">
                        The green dots show legal moves. Click 'Show Hint' if you're stuck!
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col justify-center gap-3 min-w-[200px]">
                    <button 
                        onClick={handlePracticeMove}
                        className="w-full py-3 px-4 bg-[#1152d4] hover:bg-blue-700 active:scale-95 text-white rounded-lg font-bold shadow-lg transition-all flex items-center justify-center gap-2"
                    >
                      <span>Practice Move</span>
                      <span className="material-symbols-outlined">touch_app</span>
                    </button>
                    <button 
                        onClick={handleShowHint}
                        className="w-full py-2.5 px-4 bg-slate-100 dark:bg-[#282e39] hover:bg-slate-200 dark:hover:bg-[#3b4354] active:scale-95 text-slate-700 dark:text-white rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">lightbulb</span>
                      <span>Show Hint</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column (Curriculum) */}
            <div className="lg:col-span-4 flex flex-col gap-6 h-full">
              {/* Objectives */}
              <div className="flex flex-col gap-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#111318]">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#1152d4]">checklist</span>
                    Objectives
                  </h3>
                </div>
                <div className="p-4 flex flex-col gap-3">
                  {activeLesson.objectives.map((obj, i) => (
                    <label key={i} className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center text-white ${obj.completed ? 'border-green-500 bg-green-500' : 'border-slate-300 dark:border-slate-600 group-hover:border-[#1152d4]'}`}>
                        {obj.completed && <span className="material-symbols-outlined text-sm font-bold">check</span>}
                      </div>
                      <span className={`text-sm font-medium ${obj.completed ? 'text-slate-500 dark:text-slate-400 line-through decoration-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                        {obj.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Course List */}
              <div className="flex flex-col flex-1 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111318]">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e232e] flex justify-between items-center">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Curriculum</h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-[#9da6b9]">{activeLesson.lessonIndex - 1}/{activeLesson.totalLessons} Completed</span>
                </div>
                <div className="flex-1 overflow-y-auto max-h-[400px] lg:max-h-[calc(100vh-400px)] p-2">
                  <div className="flex flex-col gap-1">
                    {COURSES.map((course) => (
                      <button 
                        key={course.id}
                        onClick={() => !course.locked && setActiveLessonId(course.id)}
                        className={`flex items-center gap-3 p-3 rounded-lg transition-colors text-left ${activeLessonId === course.id ? 'bg-[#1152d4]/5 dark:bg-[#1152d4]/10 border border-[#1152d4]/20' : 'hover:bg-slate-50 dark:hover:bg-[#1e232e]'}`}
                      >
                        {activeLessonId === course.id ? (
                          <div className="relative">
                            <span className="material-symbols-outlined text-[#1152d4] text-xl">play_circle</span>
                            <span className="absolute inset-0 rounded-full animate-ping opacity-20 bg-[#1152d4]"></span>
                          </div>
                        ) : (
                          <span className="material-symbols-outlined text-slate-400 text-xl">
                            {course.id < (activeLessonId || 0) ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                        )}
                        <div className="flex-1">
                          <p className={`text-sm font-bold ${activeLessonId === course.id ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                            {course.title}
                          </p>
                          {activeLessonId === course.id && <span className="text-xs text-[#1152d4] font-medium">In Progress</span>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Next Button */}
              <div className="grid grid-cols-1 gap-3">
                <button className="flex items-center justify-center gap-2 rounded-lg h-12 px-4 bg-slate-800 hover:bg-slate-900 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-sm font-bold transition-colors shadow-lg">
                  Next Lesson: {activeLesson.nextLesson}
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
};

// Reused Piece Component - Updated for better centering
const Piece: React.FC<{ type: string; color: 'w' | 'b'; size?: 'large'; isGhost?: boolean }> = ({ type, color, size, isGhost }) => {
  const colorClass = color === 'w' ? "piece-white" : "piece-black";
  const sizeClass = size === 'large' ? "text-3xl lg:text-5xl" : "text-2xl";
  const ghostClass = isGhost ? "opacity-40" : "";
  const hoverClass = !isGhost ? "hover:scale-110 cursor-pointer transition-transform z-10" : "";

  const iconMap: Record<string, string> = {
      'p': 'chess_pawn',
      'n': 'chess_knight',
      'b': 'chess_bishop',
      'r': 'chess_rook',
      'q': 'chess_queen',
      'k': 'chess_king'
  };

  return (
    <span className={`material-symbols-outlined ${sizeClass} ${colorClass} ${ghostClass} ${hoverClass} fill-current select-none`}>
      {iconMap[type] || 'help'}
    </span>
  );
};

export default LearnPage;
