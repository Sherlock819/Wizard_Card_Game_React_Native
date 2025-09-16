# Implementation Plan - Wizard Card Game

## Phase 1: Foundation & Core Types

- [x] 1. Clean project setup and type definitions

  - Remove all existing fantasy card game files and dependencies
  - Create clean directory structure for Wizard-specific implementation
  - Define core TypeScript interfaces (WizardCard, WizardPlayer, WizardGameState)
  - Set up basic constants and enums for Wizard game rules
  - _Requirements: 1.1, 2.1_

- [ ] 2. Implement Wizard deck system
- [x] 2.1 Create WizardDeck class with 60-card composition

  - Implement 52 regular playing cards (4 suits × 13 ranks: 2-14)
  - Add 4 Wizard cards (highest priority, no suit)
  - Add 4 Jester cards (lowest priority, no suit)
  - Create deck shuffling and validation methods
  - Write unit tests for deck composition and shuffling
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 2.2 Implement card comparison and trick resolution

  - Create card comparison logic (Wizards > Trump > Lead Suit > Off-suit > Jesters)
  - Implement trick winner determination with special cases
  - Handle Jester-led tricks (next card determines suit)
  - Handle all-Jester tricks (first Jester wins)
  - Write comprehensive tests for all card comparison scenarios
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

## Phase 2: Game Engine Core

- [ ] 3. Implement WizardEngine class
- [x] 3.1 Create game initialization and round management

  - Implement progressive dealing (Round 1: 1 card, Round 2: 2 cards, etc.)
  - Add trump card reveal logic (Wizard = dealer chooses, Jester = no trump)
  - Create round initialization with proper player rotation
  - Calculate maximum rounds based on player count
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 3.2 Implement bidding phase logic

  - Create sequential bidding system starting left of dealer
  - Add bid validation (0 to hand size)
  - Implement dealer restriction (total bids ≠ available tricks)
  - Track all player bids and validate completion
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 3.3 Implement trick-taking phase logic

  - Create trick management with proper turn order
  - Add legal play validation (follow suit if possible)
  - Implement card play execution and trick collection
  - Handle trick completion and winner determination
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

## Phase 3: Scoring System

- [ ] 4. Implement WizardScoring class
- [x] 4.1 Create scoring calculation logic

  - Implement exact bid scoring (20 + 10 per trick taken)
  - Add missed bid penalties (-10 per trick difference)
  - Create round score calculation and accumulation
  - Implement game winner determination
  - Write comprehensive scoring tests with edge cases
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

## Phase 4: React Native UI Components

- [ ] 5. Create WizardCard component
- [x] 5.1 Implement authentic card display

  - Create standard playing card layout with corner indices
  - Add special Wizard styling (purple gradient, wizard emoji)
  - Add special Jester styling (orange gradient, jester emoji)
  - Implement card back design for face-down cards
  - Add size variants (small, medium, large) for different contexts
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 5.2 Add card interaction and states

  - Implement touch interactions with press feedback
  - Add selection state visual feedback
  - Create playable/unplayable visual states
  - Add winning card highlight state
  - Implement smooth press animations
  - _Requirements: 6.1, 6.4, 6.5_

## Phase 5: Game Interface Components

- [ ] 6. Create BiddingPanel component
- [x] 6.1 Implement bid selection interface

  - Create number picker for bid selection (0 to hand size)
  - Add visual feedback for valid/invalid bids
  - Implement dealer restriction warnings and enforcement
  - Display other players' current bids
  - Add bid confirmation with clear submission
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 6.1, 6.2_

- [x] 6.2 Create TrickArea component

  - Design circular arrangement for played cards by player position
  - Add trump suit indicator with clear visibility
  - Implement lead suit highlighting
  - Create winning card emphasis before collection
  - Add smooth card collection animations
  - _Requirements: 4.7, 6.1, 6.2, 6.3_

- [x] 6.3 Create PlayerHand component

  - Implement fan-style card arrangement for player hand
  - Add legal card highlighting during play phase
  - Create smooth card selection and play animations
  - Handle different hand sizes responsively
  - Add touch-friendly card spacing and sizing
  - _Requirements: 6.1, 6.4, 6.5_

## Phase 6: Game State Management

- [ ] 7. Implement React Context for game state
- [x] 7.1 Create WizardGameContext

  - Set up React Context with WizardEngine integration
  - Implement game state updates with immutable patterns
  - Add action dispatchers for all game operations
  - Create state selectors for component consumption
  - Add error handling and validation
  - _Requirements: All requirements (state management foundation)_

- [x] 7.2 Create main GameScreen component

  - Integrate all UI components with game state
  - Implement phase-based UI rendering (bidding vs playing)
  - Add game flow orchestration and phase transitions
  - Create responsive layout for different screen sizes
  - Add loading states and error handling
  - _Requirements: 6.1, 6.2, 6.5_

## Phase 7: AI Implementation

- [ ] 8. Implement AI player system
- [ ] 8.1 Create AIBidding strategy

  - Implement hand evaluation for realistic bidding
  - Add difficulty-based bidding strategies (easy/medium/hard)
  - Create position-aware bidding (early vs late in order)
  - Add randomization to prevent predictable patterns
  - Test AI bidding against various hand compositions
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 8.2 Create AICardPlay strategy

  - Implement basic trick-taking strategy (follow suit, play high when winning)
  - Add trump suit optimization and timing
  - Create Wizard and Jester strategic timing
  - Implement difficulty-based decision making
  - Add realistic thinking delays for AI turns
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

## Phase 8: Polish & Animation

- [ ] 9. Implement game animations
- [x] 9.1 Create card dealing animations

  - Add smooth card dealing from deck to player hands
  - Implement staggered timing for realistic dealing
  - Create trump card reveal animation
  - Add deck shuffle animation between rounds
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 9.2 Add gameplay animations

  - Create card play animations from hand to trick area
  - Implement trick collection animations to winner
  - Add smooth phase transition animations
  - Create score update animations with visual feedback
  - Add winner celebration and game end animations
  - _Requirements: 6.1, 6.2, 6.3, 6.5_

## Phase 9: Testing & Optimization

- [ ] 10. Comprehensive testing
- [ ] 10.1 Create unit tests for all game logic

  - Test deck creation and shuffling
  - Test card comparison and trick resolution
  - Test bidding validation and scoring calculations
  - Test AI strategies and decision making
  - Test edge cases and error conditions
  - _Requirements: All requirements (validation)_

- [ ] 10.2 Integration testing and optimization
  - Test complete game flows from start to finish
  - Performance optimization for smooth 60fps animations
  - Add accessibility features (screen reader support, high contrast)
  - Implement game state persistence for app backgrounding
  - Final UI polish and bug fixes
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
