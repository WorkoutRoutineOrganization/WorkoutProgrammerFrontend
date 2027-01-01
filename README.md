# WorkoutProgrammerFrontend
The web app for [WorkoutProgrammer](https://github.com/WorkoutRoutineOrganization/WorkoutProgrammer), made with React, TypeScript and Vite. It is made for a phone in the gym first, and also works on a computer.

## Run it
You need [Node.js](https://nodejs.org) 22.12 or later, and the API from the WorkoutProgrammer repository.

1. In the WorkoutProgrammer folder, start the API with `cargo run`.
2. In this folder, run `npm install` once, and then `npm run dev`.
3. Open http://localhost:5173.

To use it on a phone on the same network, run `npm run dev -- --host` and open the "Network" address it shows. There are no accounts yet, so anyone on that network can then see and change everything.

The browser only talks to this server, which passes requests under `/api` on to the API at http://127.0.0.1:3000. Set the `API_URL` environment variable if the API runs elsewhere.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app and updates it while you edit |
| `npm test` | Runs the tests |
| `npm run lint` | Looks for common mistakes |
| `npm run build` | Checks the types and builds the app into `dist` |
| `npm run preview` | Serves what was built |

## What it does
- **Programs:** create a program from weeks and exercises, look at the result, and save it. Saved programs can be renamed, deleted, or used as the start of a new one.
- **Workouts:** log each exercise of a saved program. Sets and reps start with what is planned. After a top set, the app shows the weight and reps of the sets that follow, and counts how many were done.
- **Kilos:** enter a 1RM for each lift in a saved program, and its percentages are shown as weights too. Choose the smallest weight step you can load, and they are rounded to it.
- **Emerging strategies:** instead of planning every week, repeat one until your lifts stop going up. The program page shows the estimated 1RMs and suggests when to repeat the week, take an easier one, or start a new block. Nothing is added until you tap it.
- **Cardio:** log a session with its activity, minutes, and whether it was easy or hard. The page adds up the last eight weeks, next to the 150 minutes a week that the [World Health Organization](https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/) recommends as a minimum.
- **Mobility:** pick positions such as ankles or overhead, each with an assisted, bodyweight or loaded drill after the lifts. Tick drills off with one tap. A Mobility view in the diagrams shows the minutes a week for each position and muscle.
- **History:** everything logged for an exercise, in every program.
- **What it trains:** a body map, a radar chart, a table and week-by-week bars show the sets for each muscle, and whether they train max strength, max power, hypertrophy or strength endurance. They change while a program is being made. A saved program can also show only the logged sets.
- **How heavy it is:** the average intensity, the reps at 80% and 90% or more, and the INOL of each lift. Charts compare the weeks, for one lift or all of them, and tapping a week shows the INOL of its workouts. A saved program can also show the logged sets.
- **Plan against reality:** the share of planned sets done, and how far the logged RPE is from its target, for each lift and week. When a lift's RPE is at least 1 off in three workouts in a row, it suggests how to find out whether the weight or the rating is wrong.
- **Report after a block:** whether it was done, whether it was as hard as planned, and whether the lifts got stronger, each on its own. Then what that suggests, such as following a plan first before changing it. A program with planned weeks is one block.
- **A guide next to the diagrams:** what each number means, and values to aim for with how well they are supported. On a phone it opens above them. Both the guide and the values can be hidden, and the browser remembers it.
- **Exercises:** search the exercise list, add to it, and change which muscles an exercise trains.

Some behaviour to know about:

- **Max intensity can't be chosen.** Max weeks aren't meant to be planned by hand. They become Heavy+ when a program that has them is copied.
- **Nothing counts as done until it is saved.** The number of sets starts at the planned one, but it still takes a tap to log it.
- **The smallest weight step applies to every exercise and program.** It starts at 0.5 kg. Weights you type in are never rounded.
- **1RMs belong to the exercise, not the program.** They are the same in every program. Changing one changes the kilos shown for every week, but not what was logged.
- **Kilos are worked out when shown.** Sets that only go by reps left have no percentage, and so no kilos. After a top set, the weight of backoff sets follows what was logged instead of the 1RM.
- **Estimated 1RMs never replace the ones you entered.** A button next to each field fills in the estimate, and it still has to be saved.
- **A hard minute of cardio counts as two easy ones**, as in the World Health Organization's advice. Weeks start on Monday. The 150 minutes are a reference, not a goal the app sets.
- **Cardio doesn't change any program.** It isn't in the muscle diagrams either, because minutes don't translate into sets for a muscle.
- **The suggested cardio activities are one list**, `ACTIVITIES` in `src/lib/cardio.ts`. Any other name can be typed, and is suggested from then on.
- **Strength endurance is a choice for each day of an exercise**, instead of a top set. Only exercises suggested for 15 reps or more have it. The rest of about a minute is a hint, and isn't logged.
- **How heavy the logged sets were needs a 1RM.** It uses the current one, so changing it changes earlier weeks too.
- **Sets that only go by the reps left have no intensity or INOL.** Weeks with such sets are marked, because they are harder than their INOL.
- **The app shows INOL without judging it.** The usual limits are one coach's rules of thumb, and the guide next to the charts says so.
- **Suggested values are never warnings.** The guide says so where no tested value exists. Its texts are in `src/components/guides.tsx`.
- **Workouts after the last logged one don't count as missed.**
- **A report calls changes under 5% unclear.** Estimated 1RMs aren't exact enough for less. "Going up" in emerging strategies asks for less, because it only decides whether to repeat the week.
- **What a report suggests is our reasoning**, in `src/lib/report.ts`. It can't prove that the plan caused the result.
- **How weeks are decided is chosen once.** A saved program keeps its method. A new program made from it can use the other one.
- **"Train" opens the workout after the last logged one**, or the last logged one if it isn't finished. Skipped workouts before it stay skipped.
- **An unfinished new program is kept in the browser tab** until it is saved or the tab is closed.
- **Skipped mobility doesn't leave a workout unfinished.** It can only be planned on days with exercises.
- **The weight of a loaded drill starts at the last one used for it.** Change it before tapping Done.
- **History only lists exercises that have a logged top set.** Others can be found by typing their name, because the API has no list of them.

## Layout
- `src/api.ts`: the API's types and requests
- `src/pages`: one file for each page
- `src/components`: the parts that pages are made of
- `src/lib`: logic without any display, and its tests
