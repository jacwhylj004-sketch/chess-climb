// The learning path. Short lessons in the order coaches teach them: rules first, then safety and simple mates,
// then tactics (the biggest source of points below 1800), then endgames and plans.
// Step kinds:
//   info    text with an optional position and arrows
//   stars   move one piece to collect every star (no kings: rules of movement only)
//   tap     tap the right squares
//   quiz    pick the right answer
//   move    find the move (line: the moves in order, the person's and the replies; goal: 'mate' accepts any mate,
//           'good' accepts any move the engine rates about as well; accept: other moves that are fine)
//   puzzles a few real puzzles from the Lichess puzzle database on the lesson's theme
//   play    play a position out against Stockfish (goal: mate, promote or hold)
// Every position and answer here is checked by tools/check-course.mjs with chess.js and Stockfish.

export const UNITS = [
  {
    id: 'u1', title: 'Meet the pieces', color: '#3fa66b', lessons: [
      { id: 'board', title: 'The board', icon: '▦', steps: [
        { t: 'info', text: 'A chessboard has **64 squares** in 8 columns and 8 rows.\n\nThe columns are called **files** and are lettered **a to h**. The rows are called **ranks** and are numbered **1 to 8**. So every square has a name, like **e4**.\n\nWhite starts on ranks 1 and 2, Black on ranks 7 and 8.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
        { t: 'tap', text: 'Tap the square **e4**.', fen: '8/8/8/8/8/8/8/8 w - - 0 1', answer: ['e4'] },
        { t: 'tap', text: 'Tap the square **d5**.', fen: '8/8/8/8/8/8/8/8 w - - 0 1', answer: ['d5'] },
        { t: 'tap', text: 'Tap the square **h1**. (Remember: a light square is always in the bottom right corner.)', fen: '8/8/8/8/8/8/8/8 w - - 0 1', answer: ['h1'] },
        { t: 'quiz', text: 'The queens start on their own colour: the white queen on a light square, the black queen on a dark one.', q: 'Where does the white queen start?', options: ['d1', 'e1', 'd8'], answer: 0, explain: 'The white queen starts on d1, a light square. The king goes next to her on e1.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
      ] },
      { id: 'rook', title: 'The rook', icon: '♜', steps: [
        { t: 'info', text: 'The **rook** moves in straight lines: up, down, left or right, as far as it likes. It cannot jump over pieces.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'd1'], ['d4', 'a4'], ['d4', 'h4']] },
        { t: 'stars', text: 'Collect all the stars with the rook.', piece: 'r', from: 'a1', stars: ['a6', 'f6', 'f2'], par: 3 },
        { t: 'stars', text: 'The pawn is in the way. Go round it.', piece: 'r', from: 'a1', blocks: ['a4'], stars: ['b1', 'b7', 'g7'], par: 3 },
        { t: 'stars', text: 'Plan your route before you move.', piece: 'r', from: 'h8', stars: ['c8', 'c3', 'e3', 'e6'], par: 4 },
        { t: 'quiz', q: 'On an empty board, how many squares can a rook on d4 move to?', options: ['8', '14', '28'], answer: 1, explain: 'Seven along its file and seven along its rank: 14. A rook always covers 14 squares on an empty board, wherever it stands.' },
      ] },
      { id: 'bishop', title: 'The bishop', icon: '♝', steps: [
        { t: 'info', text: 'The **bishop** moves diagonally, as far as it likes.\n\nA bishop that starts on a dark square stays on dark squares all game. That is why each side has one light-squared and one dark-squared bishop.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', arrows: [['d4', 'a7'], ['d4', 'h8'], ['d4', 'a1'], ['d4', 'g1']] },
        { t: 'stars', text: 'Collect the stars with the bishop.', piece: 'b', from: 'c1', stars: ['e3', 'g5', 'd8'], par: 3 },
        { t: 'stars', text: 'One more.', piece: 'b', from: 'f1', stars: ['b5', 'e8', 'h5'], par: 3 },
        { t: 'quiz', q: 'Can a bishop on a light square ever reach a dark square?', options: ['Yes', 'No'], answer: 1, explain: 'Never. Diagonal moves always stay on the same colour.' },
      ] },
      { id: 'queen', title: 'The queen', icon: '♛', steps: [
        { t: 'info', text: 'The **queen** moves like a rook and a bishop together: straight or diagonally, as far as she likes. She is the most powerful piece.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'h8'], ['d4', 'h4'], ['d4', 'g1'], ['d4', 'd1'], ['d4', 'a1'], ['d4', 'a4'], ['d4', 'a7']] },
        { t: 'stars', text: 'Collect the stars with the queen.', piece: 'q', from: 'd1', stars: ['d7', 'a4', 'h4', 'h8'], par: 4 },
        { t: 'stars', text: 'Find the shortest route.', piece: 'q', from: 'a1', blocks: ['c3', 'b4'], stars: ['h8', 'h1', 'e4'], par: 4 },
      ] },
      { id: 'king', title: 'The king', icon: '♚', steps: [
        { t: 'info', text: 'The **king** moves one square in any direction.\n\nHe is the most important piece: if your king is trapped (checkmated), you lose. A king may never move to a square where it could be captured.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', arrows: [['d4', 'd5'], ['d4', 'e5'], ['d4', 'e4'], ['d4', 'e3'], ['d4', 'd3'], ['d4', 'c3'], ['d4', 'c4'], ['d4', 'c5']] },
        { t: 'stars', text: 'Walk the king to the stars.', piece: 'k', from: 'e1', stars: ['e2', 'f3', 'g4'], par: 3 },
        { t: 'stars', text: 'The king is slow. Count the moves.', piece: 'k', from: 'a1', stars: ['d4', 'd7'], par: 6 },
      ] },
      { id: 'knight', title: 'The knight', icon: '♞', steps: [
        { t: 'info', text: 'The **knight** moves in an **L shape**: two squares one way, then one square to the side.\n\nIt is the only piece that can **jump over** other pieces. A knight always lands on a square of the other colour.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', arrows: [['d4', 'c6'], ['d4', 'e6'], ['d4', 'f5'], ['d4', 'f3'], ['d4', 'e2'], ['d4', 'c2'], ['d4', 'b3'], ['d4', 'b5']] },
        { t: 'stars', text: 'Collect the stars with the knight.', piece: 'n', from: 'b1', stars: ['c3', 'e4', 'g5'], par: 3 },
        { t: 'stars', text: 'Hop along.', piece: 'n', from: 'g1', stars: ['h3', 'f4', 'd5', 'b6'], par: 4 },
        { t: 'tap', text: 'Tap **every square** the knight on d4 attacks.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', answer: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] },
        { t: 'stars', text: 'Knights are tricky in corners.', piece: 'n', from: 'a1', stars: ['b3', 'a5', 'c6', 'a7'], par: 4 },
      ] },
      { id: 'pawn', title: 'The pawn', icon: '♟', steps: [
        { t: 'info', text: 'The **pawn** moves straight forward one square. On its very first move it may go **two squares**.\n\nPawns never move backwards, and they **capture diagonally**, one square forward to the left or right.', fen: '8/8/8/8/3p1p2/4P3/8/8 w - - 0 1', arrows: [['e3', 'e4'], ['e3', 'd4', 'red'], ['e3', 'f4', 'red']] },
        { t: 'stars', text: 'Use the double step.', piece: 'p', from: 'e2', stars: ['e4', 'e5'], par: 2 },
        { t: 'move', text: 'Pawns capture diagonally. Take the black knight.', fen: '4k3/8/8/8/3n4/4P3/8/4K3 w - - 0 1', line: ['e3d4'] },
        { t: 'quiz', q: 'A white pawn on e4 has a black pawn right in front of it on e5. What can it do?', options: ['Capture it', 'Nothing: it is blocked', 'Jump over it'], answer: 1, explain: 'Pawns only capture diagonally, so a pawn with a piece directly in front of it is stuck.' },
      ] },
      { id: 'capture', title: 'Capturing', icon: '✕', steps: [
        { t: 'info', text: 'You **capture** by moving onto a square where an enemy piece stands. It is removed from the board.\n\nYou can never capture your own pieces, and you can never capture the king: you **checkmate** it instead.' },
        { t: 'move', text: 'Capture the black knight with your rook.', fen: 'k7/8/8/3n4/8/8/8/3RK3 w - - 0 1', line: ['d1d5'] },
        { t: 'move', text: 'Which piece can take the black queen? Take it.', fen: '4k3/8/8/8/2q5/4N3/8/4K2R w K - 0 1', line: ['e3c4'] },
        { t: 'move', text: 'Win the black rook.', fen: '7k/8/8/8/5r2/8/3B4/6K1 w - - 0 1', line: ['d2f4'] },
      ] },
    ],
  },
  {
    id: 'u2', title: 'The rules that win games', color: '#2f7fd8', lessons: [
      { id: 'check', title: 'Check', icon: '+', steps: [
        { t: 'info', text: 'When a king is attacked, it is in **check**. The player in check **must** get out of it at once. There are three ways:\n\n**1. Move** the king to a safe square.\n**2. Block** the attack with a piece.\n**3. Capture** the attacking piece.', fen: '4k3/8/8/4r3/8/2B5/8/4K3 w - - 0 1', arrows: [['e5', 'e1', 'red']] },
        { t: 'move', text: 'Your king is in check from the rook. The best way out is to **capture** it.', fen: '4k3/8/8/4r3/8/2B5/8/4K3 w - - 0 1', line: ['c3e5'] },
        { t: 'move', text: 'Give check to the black king with your rook.', fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', goal: 'check' },
        { t: 'move', text: 'You are in check. **Block** it with your bishop.', fen: '4k3/8/8/q7/8/8/2P5/2B1K3 w - - 0 1', line: ['c1d2'], accept: ['c2c3'], wrongWhy: { e1f2: 'That works too, but blocking keeps your king safe at home. Try blocking.' } },
      ] },
      { id: 'mate', title: 'Checkmate', icon: '#', steps: [
        { t: 'info', text: '**Checkmate** is check with no way out. The king is attacked and cannot move, block or capture. Checkmate wins the game straight away.', fen: '6Rk/5ppp/8/8/8/8/8/6K1 b - - 0 1', arrows: [['g8', 'h8', 'red']] },
        { t: 'move', text: 'Checkmate in one move. The black king is trapped behind its own pawns.', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', goal: 'mate', line: ['a1a8'] },
        { t: 'move', text: 'Checkmate with the queen. Your king helps.', fen: 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', goal: 'mate', line: ['h2h8'], wrongWhy: { h2c7: 'Stalemate! Black is not in check and has no move. That is a draw.' } },
        { t: 'move', text: 'Checkmate with the two rooks.', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', line: ['b1b8'] },
      ] },
      { id: 'stalemate', title: 'Stalemate', icon: '=', steps: [
        { t: 'info', text: 'If the player to move is **not in check** but has **no legal move**, it is **stalemate** and the game is a **draw**.\n\nStalemate is the classic way to throw away a won game. When you are winning, always check that your opponent still has a move.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' },
        { t: 'quiz', q: 'Black to move. What is this?', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', options: ['Check', 'Checkmate', 'Stalemate'], answer: 2, explain: 'The black king is not attacked, but every square it could go to is covered. Black has no legal move, so it is a draw.' },
        { t: 'move', text: 'Checkmate in one. Careful: one queen move here is stalemate.', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', goal: 'mate', line: ['g1g7'], wrongWhy: { g1g6: 'Stalemate! The black king has no moves but is not in check. Always leave the king a move, or give mate.' } },
      ] },
      { id: 'castle', title: 'Castling', icon: '♖', steps: [
        { t: 'info', text: '**Castling** is the only move where two pieces move at once: the king goes **two squares** towards a rook, and that rook jumps to the other side of the king.\n\nIt tucks your king away safely and brings your rook into play. You may castle only if: neither piece has moved, the squares between them are empty, and the king is **not in check** and does **not pass through or land on** an attacked square.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', arrows: [['e1', 'g1'], ['h1', 'f1']] },
        { t: 'move', text: 'Castle **kingside**: drag the king two squares to the right.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', line: ['e1g1'] },
        { t: 'quiz', q: 'Can White castle kingside here?', fen: 'r3k2r/ppp2ppp/2n5/2b5/8/8/PPP3PP/R3K2R w KQkq - 0 1', options: ['Yes', 'No'], answer: 1, explain: 'The bishop on c5 attacks g1, so the king would land on an attacked square. White can still castle queenside.' },
      ] },
      { id: 'promote', title: 'Promotion', icon: '♕', steps: [
        { t: 'info', text: 'A pawn that reaches the far end of the board **promotes**: it turns into a queen, rook, bishop or knight. Almost always you choose a **queen**.\n\nThis is why pawns get more valuable the further they go.' },
        { t: 'move', text: 'Promote the pawn to a queen.', fen: '8/4P3/8/8/8/k7/8/K7 w - - 0 1', line: ['e7e8q'] },
        { t: 'move', text: 'Promote the pawn and give **checkmate**.', fen: 'k7/ppP5/8/8/8/8/8/K7 w - - 0 1', goal: 'mate', line: ['c7c8q'], accept: ['c7c8r'] },
      ] },
      { id: 'enpassant', title: 'En passant', icon: '⇢', steps: [
        { t: 'info', text: 'One special pawn capture: when a pawn moves **two squares** and lands right **beside** an enemy pawn, that enemy pawn may capture it **as if it had moved only one square**.\n\nThis is called **en passant** ("in passing"), and it is only allowed on the very next move.', fen: 'k7/8/8/3pP3/8/8/8/K7 w - d6 0 1', arrows: [['e5', 'd6']] },
        { t: 'move', text: 'Black just played d7 to d5. Capture it en passant.', fen: 'k7/8/8/3pP3/8/8/8/K7 w - d6 0 1', line: ['e5d6'], goal: 'rule' },
      ] },
      { id: 'draws', title: 'Draws', icon: '½', steps: [
        { t: 'info', text: 'A game is a **draw** when:\n\n**Stalemate**: the player to move has no legal move and is not in check.\n**Threefold repetition**: the same position happens three times.\n**Fifty moves**: 50 moves each with no capture and no pawn move.\n**Not enough pieces** to mate: for example king against king, or king and bishop against king.\n**Agreement**: both players agree.' },
        { t: 'quiz', q: 'You have a king and a knight. Your opponent has only a king. Can you win?', options: ['Yes', 'No: it is a draw'], answer: 1, explain: 'A king and one knight (or one bishop) cannot force checkmate, so the game is drawn at once.' },
        { t: 'quiz', q: 'You are a queen down and losing. What draw could save you?', options: ['Repeating the position three times with checks', 'Moving your king back and forth'], answer: 0, explain: 'A "perpetual check" (checking again and again) forces a repetition and a draw. Losing players hunt for one; winning players must avoid it.' },
      ] },
    ],
  },
  {
    id: 'u3', title: 'Keep your pieces safe', color: '#d9822b', lessons: [
      { id: 'values', title: 'What pieces are worth', icon: '⚖', steps: [
        { t: 'info', text: 'Players count pieces in **points**:\n\n**Pawn 1 · Knight 3 · Bishop 3 · Rook 5 · Queen 9**\n\nThe king has no points: he cannot be traded. Most games between beginners are decided by who loses more points, so before every capture or trade, add them up.' },
        { t: 'quiz', q: 'You can give your rook to win their knight and a pawn. Is that a good trade?', options: ['Yes: I win 4 for 5', 'No: I give 5 for 4'], answer: 1, explain: 'A rook is 5, a knight and pawn together are 4, so you would lose a point. (This is called losing the exchange.)' },
        { t: 'quiz', q: 'Which is worth more: two rooks, or a queen?', options: ['Two rooks (10)', 'A queen (9)', 'Exactly the same'], answer: 0, explain: 'Two rooks are about 10 points, a queen about 9. In practice they are close, and the position decides.' },
        { t: 'move', text: 'Your queen can take a pawn or a knight. Take the more valuable piece.', fen: '4k3/8/3n4/8/8/1p6/8/3QK3 w - - 0 1', line: ['d1d6'], wrongWhy: { d1b3: 'That pawn is worth 1. The knight on d6 was worth 3 and also free.' } },
      ] },
      { id: 'hanging', title: 'Free pieces', icon: '!', steps: [
        { t: 'info', text: 'A piece that is attacked and **not defended** is **hanging**: it can be taken for free. Spotting hanging pieces (yours and theirs) is the most important skill at the start. Most games under 1000 are won by grabbing pieces that were left hanging.' },
        { t: 'move', text: 'The black queen is hanging. Take it.', fen: '4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', line: ['d2d5'] },
        { t: 'move', text: 'Find the free piece.', fen: 'r3k3/8/8/4b3/8/5N2/8/4K3 w - - 0 1', line: ['f3e5'] },
        { t: 'move', text: 'Find the free piece. Look at every black piece and ask: is it defended?', fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1b2P3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq - 0 1', goal: 'good', line: ['a2a3'], note: 'Nothing is hanging here, so a calm move like a3 or Bd2 is fine. Not every position has a free piece.' },
        { t: 'puzzles', text: 'Real games: find the hanging piece.', themes: ['hangingPiece'], max: 1000, count: 5 },
      ] },
      { id: 'count', title: 'Attackers and defenders', icon: '⚔', steps: [
        { t: 'info', text: 'To know if a capture is safe, **count**: how many of your pieces attack the square, and how many of theirs defend it?\n\nIf you have **more attackers** than they have defenders, you usually win the piece. Also look at **values**: taking a defended pawn with your queen loses the queen.' },
        { t: 'move', text: 'The pawn on d5 is attacked twice and defended once. Win it (Black will recapture once).', fen: '3rk3/8/8/3p4/8/8/3R4/3RK3 w - - 0 1', line: ['d2d5', 'd8d5', 'd1d5'] },
        { t: 'quiz', q: 'Should White take the pawn on e5 with the queen?', fen: 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 2 3', options: ['Yes, it is a free pawn', 'No'], answer: 1, explain: 'Trick question: the queen on f3 does not even attack e5. And never assume: look at what each piece really attacks.' },
        { t: 'move', text: 'Black threatens your knight. Move it to a **safe** square.', fen: '4k3/8/8/8/3p4/4N3/8/4K3 w - - 0 1', goal: 'good', line: ['e3f5'] },
      ] },
      { id: 'blundercheck', title: 'The safety check', icon: '✓', steps: [
        { t: 'info', text: 'Strong players run a quick check **before every move**. Coaches call it the blunder check.\n\n**1. What did their last move do?** Does it attack something? Threaten mate?\n**2. Checks, captures, threats**: look at these for both sides, every move.\n**3. Before you let go**: after my move, is anything of mine **left hanging**? Can they give a dangerous check?\n\nPlaying a move without this check is called "hope chess". It is the habit that holds most players back.' },
        { t: 'move', text: 'Black just moved the bishop to b4. What does it threaten? Deal with it.', fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1b2P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 4 4', goal: 'good', line: ['d2d3'], note: 'Bb4 pins the knight on c3. It is not a real threat yet. Calm moves like d3, Bd3 or Bc4 are fine. Seeing that is part of the check.' },
        { t: 'move', text: 'It is your move. Is anything hanging? Then play.', fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', goal: 'good', line: ['b1c3'], note: 'Black took your e4 pawn. You can win it back or develop: Nc3 and d3 are both fine. Never take without checking what comes back.' },
        { t: 'puzzles', text: 'Spot the danger.', themes: ['hangingPiece', 'defensiveMove'], max: 1100, count: 5 },
      ] },
    ],
  },
  {
    id: 'u4', title: 'Checkmate patterns', color: '#c2453d', lessons: [
      { id: 'backrank', title: 'Back-rank mate', icon: '▁', steps: [
        { t: 'info', text: 'A king behind a wall of its own pawns can be mated by a rook or queen on the **back rank**. Watch out for it in your own games too: a "luft" move like h3 gives your king a way out.', fen: '3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1' },
        { t: 'move', text: 'Mate on the back rank.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', goal: 'mate', line: ['d1d8'] },
        { t: 'puzzles', text: 'Back-rank mates from real games.', themes: ['backRankMate'], max: 1200, count: 5 },
      ] },
      { id: 'mate1', title: 'Mate in one', icon: '#', steps: [
        { t: 'info', text: 'Before every move, look for **checks**. Sometimes one of them is mate.' },
        { t: 'move', text: 'The knight can deliver a famous mate. Find it.', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', goal: 'mate', line: ['g5f7'] },
        { t: 'puzzles', text: 'Find the mate in one.', themes: ['mateIn1'], max: 1000, count: 8 },
      ] },
      { id: 'basicmates', title: 'Mate with the queen', icon: '♛', steps: [
        { t: 'info', text: 'With a king and queen against a lone king you can always win. The method:\n\n**1.** Use the queen to make a **box** around the king, a knight\'s move away, and shrink it.\n**2.** When the king is on the edge, **bring your own king** close.\n**3.** Mate with the queen next to the enemy king, protected by your king.\n\nAlways check for stalemate before each queen move.' },
        { t: 'play', text: 'Checkmate the black king. Stockfish defends as well as it can.', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', moves: 20 },
      ] },
      { id: 'rookmate', title: 'Mate with rooks', icon: '♜', steps: [
        { t: 'info', text: 'Two rooks mate easily with the **ladder**: the rooks take turns checking, pushing the king one rank at a time to the edge.\n\nOne rook needs the king\'s help: push the king to the edge using **opposition** (the kings facing each other), then check along the edge.' },
        { t: 'play', text: 'Mate with the two rooks (the ladder).', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', moves: 15 },
        { t: 'play', text: 'Now with one rook. Take your time.', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', goal: 'mate', moves: 35 },
      ] },
      { id: 'patterns', title: 'Famous mating patterns', icon: '★', steps: [
        { t: 'info', text: 'Some mates come up again and again. Knowing them by sight makes you find them in a second:\n\n**Smothered mate**: a knight mates a king boxed in by its own pieces.\n**Anastasia\'s mate**: knight and rook trap the king on the edge.\n**Arabian mate**: rook and knight in the corner.\n**Boden\'s mate**: two bishops on crossing diagonals.' },
        { t: 'puzzles', text: 'Smothered mates.', themes: ['smotheredMate'], max: 1600, count: 3 },
        { t: 'puzzles', text: 'Anastasia, Arabian and Boden.', themes: ['anastasiaMate', 'arabianMate', 'bodenMate', 'hookMate'], max: 1600, count: 4 },
      ] },
      { id: 'mate2', title: 'Mate in two', icon: '##', steps: [
        { t: 'info', text: 'A mate in two often starts with a **check** or a **sacrifice** that forces the reply. Look at **forcing moves** first: checks, then captures, then threats.' },
        { t: 'puzzles', text: 'Mate in two.', themes: ['mateIn2'], max: 1300, count: 6 },
      ] },
    ],
  },
  {
    id: 'u5', title: 'Opening principles', color: '#8d5bd6', lessons: [
      { id: 'center', title: 'Take the centre', icon: '◎', steps: [
        { t: 'info', text: 'The four centre squares (**d4, e4, d5, e5**) are the most important at the start. Pieces in the centre reach more squares, and pawns there give your pieces room.\n\nGood first moves: **1.e4** or **1.d4**.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', arrows: [['e2', 'e4'], ['d2', 'd4']] },
        { t: 'move', text: 'Play a strong first move.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', line: ['e2e4'], accept: ['d2d4', 'c2c4', 'g1f3'] },
        { t: 'quiz', q: 'Which of these first moves does least for the centre?', options: ['1.e4', '1.Nf3', '1.h4'], answer: 2, explain: '1.h4 does nothing for the centre and weakens your king\'s side.' },
      ] },
      { id: 'develop', title: 'Develop your pieces', icon: '♘', steps: [
        { t: 'info', text: 'In the opening, bring out (**develop**) your knights and bishops quickly, usually **knights before bishops**. Each move should bring a new piece into play.\n\nAvoid moving the same piece twice, and do not bring the **queen** out early: she gets chased around and you lose time.' },
        { t: 'move', text: 'Develop a piece towards the centre.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', line: ['g1f3'], accept: ['b1c3', 'f1c4'], goal: 'good' },
        { t: 'move', text: 'Keep developing.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', line: ['f1c4'], accept: ['f1b5', 'b1c3', 'd2d4'], goal: 'good' },
      ] },
      { id: 'castling2', title: 'Castle early', icon: '♔', steps: [
        { t: 'info', text: 'A king in the centre gets attacked once the position opens. **Castle in the first ten moves** in most games. Then connect your rooks by moving the queen.' },
        { t: 'move', text: 'Your pieces are out. Make your king safe.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', line: ['e1g1'], goal: 'good' },
      ] },
      { id: 'traps', title: 'Early traps', icon: '⚠', steps: [
        { t: 'info', text: 'Two quick mates every beginner must know, so they never happen to you:\n\n**Scholar\'s mate**: White\'s queen and bishop attack **f7** (only defended by the king) and mate there.\n**Fool\'s mate**: pushing the f and g pawns opens the king to a queen check on the diagonal.' },
        { t: 'move', text: 'White threatens Qxf7, mate. Stop it.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'black', line: ['g7g6'], accept: ['d8e7', 'd8f6'], goal: 'good', wrongWhy: { g8f6: 'Natural, but Qxf7 is checkmate! The knight does not cover f7.' } },
        { t: 'move', text: 'White has played f3 and g4. Punish it.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', orientation: 'black', goal: 'mate', line: ['d8h4'] },
      ] },
      { id: 'openingtactics', title: 'Tactics in the opening', icon: '⚡', steps: [
        { t: 'info', text: 'Openings are full of quick tricks against undeveloped or loose pieces. Keep using the safety check from move one.' },
        { t: 'puzzles', text: 'Opening tactics from real games.', themes: ['opening'], max: 1200, count: 6 },
      ] },
    ],
  },
  {
    id: 'u6', title: 'Tactics', color: '#d14c8a', lessons: [
      { id: 'fork', title: 'Forks', icon: '⑂', steps: [
        { t: 'info', text: 'A **fork** is one piece attacking **two** things at once. Your opponent can only save one.\n\nKnights are the best forkers, but every piece (even a pawn) can fork. Forks with **check** are the strongest, because the king must move first.' },
        { t: 'move', text: 'Fork the king and the rook with your knight.', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', line: ['b5c7', 'e8d7', 'c7a8'] },
        { t: 'move', text: 'Fork two pieces with a pawn.', fen: 'k7/8/8/2n1b3/8/3PP3/8/K7 w - - 0 1', line: ['d3d4'], goal: 'good' },
        { t: 'move', text: 'Fork with the queen.', fen: 'r5k1/6pp/8/8/8/8/6PP/3Q2K1 w - - 0 1', line: ['d1d5', 'g8h8', 'd5a8'] },
        { t: 'puzzles', text: 'Forks from real games.', themes: ['fork'], max: 1200, count: 6 },
      ] },
      { id: 'pin', title: 'Pins', icon: '📌', steps: [
        { t: 'info', text: 'A **pin** attacks a piece that cannot move without exposing something more valuable behind it.\n\nIf the piece behind is the **king**, the pinned piece is not allowed to move at all. Attack a pinned piece again (often with a pawn) to win it.' },
        { t: 'move', text: 'The knight on e5 is pinned to its king. Attack it.', fen: '4k3/8/8/4n3/8/3P4/8/K3R3 w - - 0 1', line: ['d3d4'], goal: 'good' },
        { t: 'puzzles', text: 'Pins from real games.', themes: ['pin'], max: 1300, count: 6 },
      ] },
      { id: 'skewer', title: 'Skewers', icon: '➶', steps: [
        { t: 'info', text: 'A **skewer** is a pin the other way round: the **more valuable** piece is in front. When it moves away, you take the piece behind.' },
        { t: 'move', text: 'Skewer the king and queen with the bishop.', fen: '7q/8/8/B3k3/8/8/8/K7 w - - 0 1', line: ['a5c3', 'e5e6', 'c3h8'] },
        { t: 'puzzles', text: 'Skewers from real games.', themes: ['skewer'], max: 1400, count: 5 },
      ] },
      { id: 'discovered', title: 'Discovered attacks', icon: '↯', steps: [
        { t: 'info', text: 'Move one piece out of the way to **uncover** an attack by the piece behind it. The piece that moves can make its own threat too, so you get two attacks at once.\n\nIf the uncovered attack is a check, it is a **discovered check**, one of the strongest weapons in chess.' },
        { t: 'move', text: 'Uncover an attack on the black queen.', fen: '3q2k1/5ppp/8/8/8/3B4/5PPP/3Q2K1 w - - 0 1', line: ['d3h7', 'g8h7', 'd1d8'] },
        { t: 'puzzles', text: 'Discovered attacks.', themes: ['discoveredAttack', 'discoveredCheck'], max: 1400, count: 6 },
      ] },
      { id: 'defender', title: 'Remove the defender', icon: '⊘', steps: [
        { t: 'info', text: 'If a piece is only safe because something guards it, **capture or chase away the guard**, then take the piece. Related ideas: **deflection** (lure the defender away) and **attraction** (lure a piece onto a bad square).' },
        { t: 'puzzles', text: 'Capture the defender.', themes: ['capturingDefender'], max: 1500, count: 4 },
        { t: 'puzzles', text: 'Deflection and attraction.', themes: ['deflection', 'attraction'], max: 1500, count: 4 },
      ] },
      { id: 'trapped', title: 'Trapped pieces', icon: '⛓', steps: [
        { t: 'info', text: 'A piece with **no safe squares** can be attacked and won. Bishops and queens that grab pawns deep in enemy territory get trapped often.' },
        { t: 'puzzles', text: 'Trap a piece.', themes: ['trappedPiece'], max: 1600, count: 5 },
      ] },
      { id: 'mixed1', title: 'Tactics mix', icon: '🎯', steps: [
        { t: 'info', text: 'In real games nobody tells you which tactic is there. Use the order: **checks, captures, threats**.' },
        { t: 'puzzles', text: 'Mixed tactics.', themes: [], max: 1400, count: 10 },
      ] },
    ],
  },
  {
    id: 'u7', title: 'Endgames', color: '#3a9fb0', lessons: [
      { id: 'square', title: 'The rule of the square', icon: '◻', steps: [
        { t: 'info', text: 'Can a king catch a passed pawn? Draw a **square** from the pawn to its promotion rank. If the king can **step into** that square on its move, it catches the pawn.', fen: '8/8/8/8/1P6/8/7k/K7 b - - 0 1', arrows: [['b4', 'b8'], ['b4', 'f4'], ['f4', 'f8'], ['b8', 'f8']] },
        { t: 'quiz', q: 'Black to move. Can the black king on h2 catch the pawn?', fen: '8/8/8/8/1P6/8/7k/K7 b - - 0 1', options: ['Yes', 'No'], answer: 1, explain: 'The square runs from b4 to f8. The king on h2 can only reach g3 this move, which is outside it. The pawn queens.' },
        { t: 'quiz', q: 'And with the king on g3?', fen: '8/8/8/8/1P6/6k1/8/K7 b - - 0 1', options: ['Yes', 'No'], answer: 0, explain: 'From g3 the king steps to f4, inside the square, and then walks with the pawn: e5, d6, c7 and takes it on b8.' },
      ] },
      { id: 'opposition', title: 'King and pawn', icon: '♙', steps: [
        { t: 'info', text: 'With king and pawn against king, the **king leads** and the pawn follows. Get your king **in front of the pawn**.\n\nThe kings standing face to face with one square between them is called **opposition**. The side that does **not** have to move "has the opposition" and usually wins the fight for squares.\n\nA king **two squares in front** of its pawn always wins.' },
        { t: 'play', text: 'Win: promote the pawn. Lead with your king.', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', goal: 'promote', moves: 30 },
        { t: 'puzzles', text: 'Pawn endgames.', themes: ['pawnEndgame'], max: 1500, count: 4 },
      ] },
      { id: 'lucena', title: 'Lucena: build a bridge', icon: '🌉', steps: [
        { t: 'info', text: 'The most important rook endgame win. Your king is in front of your pawn on the 7th rank and needs to come out.\n\n**1.** Cut the enemy king off with your rook (check from the side).\n**2.** Put your rook on the **4th rank**.\n**3.** Walk your king out; when the checks come, block them with your rook. This is "building a bridge".' },
        { t: 'play', text: 'Win this Lucena position.', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'promote', moves: 30 },
      ] },
      { id: 'philidor', title: 'Philidor: hold the draw', icon: '🛡', steps: [
        { t: 'info', text: 'The key rook endgame **defence**. Keep your rook on your **6th rank** so the enemy king cannot come forward. When the pawn moves to the 6th, drop your rook to the back and give **checks from behind**: the king has nowhere to hide.' },
        { t: 'play', text: 'You are Black. Hold the draw for 20 moves.', fen: '4k3/8/r7/4PK2/8/8/8/7R b - - 0 1', goal: 'hold', moves: 20, orientation: 'black' },
      ] },
      { id: 'endmix', title: 'Endgame practice', icon: '♔', steps: [
        { t: 'puzzles', text: 'Rook endgames.', themes: ['rookEndgame'], max: 1600, count: 4 },
        { t: 'puzzles', text: 'Other endgames.', themes: ['endgame'], max: 1600, count: 4 },
      ] },
    ],
  },
  {
    id: 'u8', title: 'Plans and strategy', color: '#6b8e23', lessons: [
      { id: 'activity', title: 'Active pieces', icon: '↗', steps: [
        { t: 'info', text: 'When there is no tactic, improve your **worst piece**. Pieces want open lines and central squares:\n\n**Rooks** belong on **open files** (no pawns) and on the 7th rank.\n**Knights** love **outposts**: squares in the enemy half that pawns can no longer attack.\n**Bishops** want long open diagonals.' },
        { t: 'move', text: 'Put a rook on the open file.', fen: 'r4rk1/pp3ppp/2n1b3/2p5/8/2N1BN2/PPP2PPP/R4RK1 w - - 0 1', line: ['f1d1'], accept: ['a1d1', 'f1e1', 'a1e1'] },
        { t: 'quiz', q: 'A knight on d5 that no black pawn can attack, or a knight on a3. Which is stronger?', options: ['The knight on d5', 'The knight on a3', 'They are equal'], answer: 0, explain: 'From d5 a knight reaches 8 squares, many deep in the enemy camp, and nothing cheap can chase it away. That is an outpost. On a3 it reaches only 4. "A knight on the rim is dim."' },
        { t: 'puzzles', text: 'Find the strong move.', themes: ['quietMove'], max: 1600, count: 4 },
      ] },
      { id: 'pawns', title: 'Pawn structure', icon: '♙', steps: [
        { t: 'info', text: 'Pawns cannot move back, so pawn weaknesses last all game:\n\n**Isolated pawn**: no friendly pawn on the files next to it. It must be defended by pieces.\n**Doubled pawns**: two pawns on one file. They block each other.\n**Backward pawn**: left behind its neighbours, often on a half-open file.\n**Passed pawn**: no enemy pawn can stop it. Push it!' },
        { t: 'quiz', q: 'In an endgame, which pawn is usually most valuable?', options: ['A passed pawn', 'A doubled pawn', 'An isolated pawn'], answer: 0, explain: 'A passed pawn ties down enemy pieces and can win the game by promoting. "Passed pawns must be pushed."' },
        { t: 'puzzles', text: 'Advanced pawns.', themes: ['advancedPawn', 'promotion'], max: 1600, count: 4 },
      ] },
      { id: 'kingsafety', title: 'Attack the king', icon: '⚔', steps: [
        { t: 'info', text: 'Attack when the enemy king is **weak**: still in the centre, or its pawn cover has been pushed or broken. Bring more pieces to the attack than they have defending, and open lines with pawns or sacrifices.\n\nThe same rules tell you how to defend: keep your pawn shield, and do not let pieces wander away from your king.' },
        { t: 'puzzles', text: 'Kingside attacks.', themes: ['kingsideAttack', 'exposedKing'], max: 1600, count: 6 },
      ] },
      { id: 'convert', title: 'Winning won games', icon: '🏁', steps: [
        { t: 'info', text: 'Being ahead is not the same as winning. When you are up material:\n\n**Trade pieces** (not pawns): the fewer pieces, the bigger your advantage.\n**Stay safe**: run the safety check every move. Most lost winning positions come from one careless move.\n**Watch for stalemate and perpetual check** near the end.' },
        { t: 'puzzles', text: 'Finish the job.', themes: ['crushing'], max: 1500, count: 6 },
      ] },
    ],
  },
  {
    id: 'u9', title: 'Calculation', color: '#b8860b', lessons: [
      { id: 'candidates', title: 'Candidate moves', icon: '?', steps: [
        { t: 'info', text: 'Before you move, list your **candidate moves**: all checks, all captures, and moves that make threats. Then look at each a few moves deep, including your opponent\'s **best** reply, not the one you hope for.\n\nThese longer puzzles train you to see further. Take your time; accuracy matters more than speed.' },
        { t: 'puzzles', text: 'Mate in three.', themes: ['mateIn3'], max: 1800, count: 4 },
        { t: 'puzzles', text: 'Long combinations.', themes: ['long', 'veryLong'], max: 1800, count: 4 },
      ] },
      { id: 'sacrifice', title: 'Sacrifices', icon: '🔥', steps: [
        { t: 'info', text: 'A **sacrifice** gives up material on purpose to get something bigger: a mate, more material back, or a crushing attack. Calculate it to the end before you play it.' },
        { t: 'puzzles', text: 'Sacrifices.', themes: ['sacrifice'], max: 1900, count: 6 },
      ] },
      { id: 'defence', title: 'Defending', icon: '🛡', steps: [
        { t: 'info', text: 'Good defence wins games too. When you are attacked: find the threat, look for **counter-attacks** and **in-between moves** (intermezzo), and do not give up material that you do not need to.' },
        { t: 'puzzles', text: 'Defensive moves and in-between moves.', themes: ['defensiveMove', 'intermezzo'], max: 1900, count: 6 },
      ] },
      { id: 'advanced', title: 'Advanced tactics', icon: '♛', steps: [
        { t: 'info', text: 'The tactics strong players use: **interference** (block a defender\'s line), **clearance** (empty a square or line), **x-ray** (attack through a piece), **zugzwang** (every move makes it worse).' },
        { t: 'puzzles', text: 'Interference, clearance and x-ray.', themes: ['interference', 'clearance', 'xRayAttack'], max: 2100, count: 6 },
        { t: 'puzzles', text: 'Zugzwang.', themes: ['zugzwang'], max: 2100, count: 3 },
      ] },
    ],
  },
];

export const ALL_LESSONS = UNITS.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u })));
