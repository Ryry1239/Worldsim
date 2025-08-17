# Village Simulation Game

## Overview
The Village Simulation Game is a simulation project that allows users to manage a virtual village populated by individuals. Players can interact with various aspects of the village, including its inhabitants, buildings, and events.

## Project Structure
The project is organized into the following directories:

- **src/**: Contains all the source code for the simulation.
  - **core/**: Implements core functionalities, including pseudo-random number generation.
    - `prng.ts`: Contains the `PRNG` class for generating random numbers.
  - **domain/**: Defines the main entities of the simulation.
    - `person.ts`: Represents an individual in the village.
    - `village.ts`: Manages a collection of `Person` instances.
    - `events.ts`: Handles event-related logic.
  - **data/**: Stores static data used in the simulation.
    - `names.ts`: Contains an array of names for individuals.
    - `roles.ts`: Lists different roles individuals can have.
    - `buildings.ts`: Represents various buildings in the village.
    - `biomes.ts`: Lists different biomes in the simulation.
    - `rules.ts`: Contains the rules governing the simulation.
    - `seeds.ts`: Provides seed values for the random number generator.
  - **sim/**: Contains the simulation logic and scenarios.
    - `world.ts`: Represents the entire simulation environment.
    - **scenarios/**: Contains different scenarios for the simulation.
      - `day_one.ts`: Sets up the initial state for the first day of the simulation.
  - `index.ts`: The entry point for the application.

## Getting Started
To get started with the Village Simulation Game, follow these steps:

1. Clone the repository:
   ```
   git clone <repository-url>
   ```

2. Navigate to the project directory:
   ```
   cd village-simulation-game
   ```

3. Install the dependencies:
   ```
   npm install
   ```

4. Run the simulation:
   ```
   npm start
   ```

## Contributing
Contributions are welcome! Please feel free to submit a pull request or open an issue for any suggestions or improvements.

## License
This project is licensed under the MIT License. See the LICENSE file for more details.