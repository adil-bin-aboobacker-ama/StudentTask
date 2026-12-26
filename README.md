# Study Buddy

A daily maths and English practice app for Class 7. It runs in the tablet's browser, installs to the home screen and works offline. Days 1 to 30 are included for both subjects.

## Rules in the app
- Each subject has one 10-question match a day. Each question is worth 3 points; the pass mark is 21/30.
- Two tries on the first day and two on the next, with hints on retries. After that the answers are shown and the set comes back once all available days are done.
- The next set opens at 6 am the following day.
- Passing a match earns 1 star for 21 points, 2 stars for 24 or 27 points, and 3 stars for 30 points.
- A daily streak grows when at least one subject wins a match during that app day. Missing a day resets the streak only.
- Football trophies are awarded every 3 completed days, from 3 through 30 (a day counts when both subjects are passed).
- Gift message: all 30 days attempted in both subjects and first tries average 80% or more.
- The app asks for the student’s name once, saves it on the tablet, and shows it on the home screen. A parent can change it in Parent settings.
- Answers are saved on the tablet as you work. Use **Save & Next** to move between questions; a submitted retry starts with a blank answer draft.

## 1. Set up your computer
1. Install Git from https://git-scm.com and restart VS Code.
2. Create a free account at https://github.com.
3. Unzip the project, then in VS Code choose File > Open Folder and pick `study-buddy`.
4. Optional: install the "Live Server" extension, right-click `index.html` and choose "Open with Live Server" to try the app.

You do not need MongoDB or Antigravity.

## 2. Put the code on GitHub
On GitHub, create a **public** repository named `study-buddy`, with no README. (Free GitHub Pages needs a public repository.)

In the VS Code terminal, replace the capitals with your details:

    git config --global user.name "YOUR NAME"
    git config --global user.email "YOUR_GITHUB_EMAIL"
    git init
    git add .
    git commit -m "First version"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/study-buddy.git
    git push -u origin main

Sign in when asked. Your commit email is visible in a public repository; GitHub's "noreply" address (Settings > Emails) avoids that.

## 3. Publish the app
In the repository: Settings > Pages > Source "Deploy from a branch" > Branch `main`, folder `/ (root)` > Save.

After a few minutes the app is at `https://YOUR_USERNAME.github.io/study-buddy/`.

## 4. Set up the email report
1. Open https://script.google.com and create a new project.
2. Replace its code with the contents of `email-report.gs`.
3. Change `parent@example.com` to the parent's address **in Google only**, so it never goes to GitHub. Save.
4. Deploy > New deployment > type "Web app". Set "Execute as: Me" and "Who has access: Anyone".
5. Authorise it when asked. It sends mail from your Google account. If Google warns the app is unverified, this is your own script: choose Advanced and continue.
6. Copy the web app URL. Keep it private, and do not add it to the code.

## 5. Install on the tablet
1. Open the app address in Chrome on the tablet.
2. Tap the three-dot menu > "Add to Home screen" > Install.
3. Open Study Buddy from the home screen while online. On first launch, enter the student’s name.
4. Tap "Parent settings", create a PIN, paste the web app URL and tap "Save and send a test email".
5. Check the inbox and the spam folder. Reports include the student’s name, completion date and subject in the subject line and body.

Progress and unfinished answer drafts are stored only on the tablet. Clearing Chrome's site data erases them. Existing Study Buddy progress is kept when updating the app; older completed matches count as at least one star if they do not yet have a saved star total.

## 6. Make changes later
Edit the files, then:

    git add .
    git commit -m "Describe the change"
    git push

The tablet picks up the change the next time the app is opened online (GitHub can take a few minutes). Add new days at the end of each list in `questions.js`. With Node.js installed, `node tests/test.js` checks all 30 days, question categories and formats, star rewards, trophy milestones and streak behavior.

## Try the match features
- Start a match, enter an answer and close/reopen the app before submitting to check that your draft is restored.
- Tap **Save & Next** to move through questions. Saved questions show a tick, and the answered count updates at the top.
- Use the device Back button or **Home** from a quiz, result or Parent settings; each returns to the home screen. Reopen a quiz to check that its draft remains. After submitting, Back must not reopen that quiz.
- In Chrome’s device toolbar, check widths of 320, 480, 768 and 1280 pixels for sideways scrolling, button size, name wrapping and trophy columns.
- Submit a match with 21, 24, or 30 points to see the star rewards. Submit a passing match in each subject to complete a day and advance the trophy cabinet.
- Win a match in one app day and another before 6 am the next day to grow the streak. Skip an app day to see the displayed streak reset; progress and trophies remain.
- Run `node tests/test.js` to verify the rules and milestones.
