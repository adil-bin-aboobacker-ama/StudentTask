# Study Buddy

A daily maths and English practice app for Class 7. It runs in the tablet's browser, installs to the home screen and works offline. Days 1 to 7 are included.

## Rules in the app
- Each subject has one set of 10 questions a day, 3 marks each. The pass mark is 21/30.
- Two tries on the first day and two on the next, with hints on retries. After that the answers are shown and the set comes back once all available days are done.
- The next set opens at 6 am the following day.
- Badges at 3, 7, 15 and 30 days (a day counts when both subjects are passed).
- Gift message: all 30 days attempted in both subjects and first tries average 80% or more.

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
3. Open Study Buddy from the home screen while online.
4. Tap "Parent settings", create a PIN, paste the web app URL and tap "Save and send a test email".
5. Check the inbox and the spam folder.

Progress is stored only on the tablet. Clearing Chrome's site data erases it.

## 6. Make changes later
Edit the files, then:

    git add .
    git commit -m "Describe the change"
    git push

The tablet picks up the change the next time the app is opened online (GitHub can take a few minutes). Add new days at the end of each list in `questions.js`. With Node.js installed, `node tests/test.js` checks the rules and the question format.
