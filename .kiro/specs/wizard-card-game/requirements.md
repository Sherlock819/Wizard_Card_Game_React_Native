# Requirements Document

## Introduction

The Wizard Card Game is a React Native mobile implementation of the classic trick-taking card game designed by Ken Fisher in 1984. This digital version faithfully recreates the original game mechanics for 3-6 players, featuring the unique 60-card deck with Wizards and Jesters, progressive dealing, strategic bidding, and precise scoring rules that make Wizard a beloved card game.

## Requirements

### Requirement 1: Core Game Structure

**User Story:** As a player, I want to play the authentic Wizard card game with proper round progression, so that I experience the classic gameplay.

#### Acceptance Criteria

1. WHEN starting a new game THEN the system SHALL support exactly 3-6 players
2. WHEN beginning each round THEN cards SHALL be dealt progressively (Round 1: 1 card, Round 2: 2 cards, etc.)
3. WHEN all cards for a round are dealt THEN one additional card SHALL be revealed to determine trump suit
4. WHEN the revealed card is a Wizard THEN the dealer SHALL choose the trump suit
5. WHEN the revealed card is a Jester THEN there SHALL be no trump suit for that round
6. WHEN the maximum number of rounds is reached THEN the game SHALL end and declare a winner

### Requirement 2: Wizard Deck Composition

**User Story:** As a player, I want the game to use the authentic 60-card Wizard deck, so that the game maintains its unique character.

#### Acceptance Criteria

1. WHEN the deck is created THEN it SHALL contain exactly 52 regular playing cards (13 ranks × 4 suits)
2. WHEN the deck is created THEN it SHALL contain exactly 4 Wizard cards (highest priority)
3. WHEN the deck is created THEN it SHALL contain exactly 4 Jester cards (lowest priority)
4. WHEN the deck is shuffled THEN all 60 cards SHALL be randomly distributed
5. WHEN cards are dealt THEN they SHALL come from the shuffled deck in order

### Requirement 3: Bidding Phase Rules

**User Story:** As a player, I want to make strategic bids for tricks I'll win, so that I can compete for points based on accuracy.

#### Acceptance Criteria

1. WHEN the bidding phase begins THEN each player SHALL bid in turn order starting left of dealer
2. WHEN making a bid THEN it SHALL be between 0 and the number of cards dealt that round
3. WHEN the dealer bids last THEN the total of all bids SHALL NOT equal the number of tricks available
4. WHEN the dealer's bid would make totals equal THEN the system SHALL prevent that bid
5. WHEN all valid bids are made THEN the trick-taking phase SHALL begin

### Requirement 4: Trick-Taking Rules

**User Story:** As a player, I want to play cards following traditional trick-taking rules with Wizard-specific exceptions, so that gameplay is strategic and authentic.

#### Acceptance Criteria

1. WHEN playing a card THEN players SHALL follow the lead suit if they have cards of that suit
2. WHEN unable to follow suit THEN players MAY play any card from their hand
3. WHEN a Wizard is played THEN it SHALL win the trick regardless of other cards played
4. WHEN a Jester is played THEN it SHALL lose to any other card (including other Jesters)
5. WHEN only Jesters are played THEN the first Jester played SHALL win the trick
6. WHEN a Jester leads THEN the next card played SHALL determine the lead suit
7. WHEN determining trick winner THEN priority SHALL be: Wizards > Trump suit > Lead suit > Off-suit > Jesters

### Requirement 5: Scoring System

**User Story:** As a player, I want accurate scoring based on bid fulfillment, so that strategic bidding is rewarded appropriately.

#### Acceptance Criteria

1. WHEN a player makes exactly their bid THEN they SHALL score 20 points plus 10 points per trick taken
2. WHEN a player takes more tricks than bid THEN they SHALL lose 10 points per extra trick
3. WHEN a player takes fewer tricks than bid THEN they SHALL lose 10 points per missed trick
4. WHEN the round ends THEN all scores SHALL be calculated and added to running totals
5. WHEN the game ends THEN the player with the highest total score SHALL win

### Requirement 6: User Interface Requirements

**User Story:** As a player, I want clear visual feedback and intuitive controls, so that I can easily understand game state and make decisions.

#### Acceptance Criteria

1. WHEN it's my turn to bid THEN valid bid options SHALL be clearly displayed
2. WHEN it's my turn to play THEN legal cards SHALL be highlighted and playable
3. WHEN trump suit is determined THEN it SHALL be prominently displayed throughout the round
4. WHEN viewing other players THEN their current bids and scores SHALL be visible
5. WHEN a trick is complete THEN the winning card SHALL be highlighted before collection

### Requirement 7: AI Player Behavior

**User Story:** As a player, I want to play against competent AI opponents, so that I can enjoy the game when other humans aren't available.

#### Acceptance Criteria

1. WHEN starting a game with fewer than desired players THEN AI SHALL fill remaining positions
2. WHEN AI players bid THEN they SHALL analyze their hands and bid reasonably
3. WHEN AI players play cards THEN they SHALL follow optimal trick-taking strategy
4. WHEN AI makes decisions THEN there SHALL be realistic delays to simulate thinking
5. WHEN playing against AI THEN their skill level SHALL be consistent with selected difficulty
