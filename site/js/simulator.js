import { esc } from "./util.js";

export const scenarios = [
  {
    id: "discovery",
    title: "Discovery call",
    setting: "Harborline's operations director opens with: 'We need AI for the outage desk.' You are on the first call. Thirty minutes.",
    start: "a",
    nodes: {
      a: {
        prompt: "What do you do first?",
        choices: [
          { label: "Ask to watch one analyst handle a ticket, and ask how they know a draft was good today.", next: "b", score: 2, coach: "Strong. The job and the baseline live with the person who does the work. Systems come second." },
          { label: "Ask which systems store outage and account data.", next: "b", score: 1, coach: "Useful, and early. You still do not know the job or how a good day is counted. Ask that before you draw boxes." },
          { label: "Share a voice-agent reference architecture and propose a build.", next: "b", score: 0, coach: "You pitched a solution before the problem. Directors remember the pitch when the pilot misses the real bottleneck." },
        ],
      },
      b: {
        prompt: "They say storm volume spikes, drafts take several minutes, and a wrong safety instruction would be unacceptable. What do you pull on?",
        choices: [
          { label: "Ask what a wrong answer costs, who handles downed wires today, and who would sign off on a new path.", next: "c", score: 2, coach: "Strong. You separated a throughput problem from a safety problem and found the approver." },
          { label: "Ask for twenty redacted tickets after the call.", next: "c", score: 1, coach: "You will need those tickets for an eval. Still name the safety case and the owner on this call, or the sample will be the easy tickets." },
          { label: "Say the model will know the outage map if you paste it into the prompt.", next: "c", score: 0, coach: "Pasting a map is not a source of truth, and it is not a safety design. Restoration times belong to the outage system." },
        ],
      },
      c: {
        prompt: "How do you close the call?",
        choices: [
          { label: "Restate the job, the baseline you still need, the safety constraint, and a one-page qualification as the next artifact.", next: "end", score: 2, coach: "Strong. You left with a problem statement and a next artifact, not a vibe." },
          { label: "Book a demo for next week with whatever you can assemble.", next: "end", score: 1, coach: "A demo can help, and without a qualification page it will be judged as theater. Send the page first." },
          { label: "Promise a six-month platform program in the follow-up email.", next: "end", score: 0, coach: "You expanded scope on call one. FDEs earn a platform by finishing a slice." },
        ],
      },
      end: { ending: true, prompt: "Call complete. Read the coaching against the score, then write the one-page qualification whether or not you scored well." },
    },
  },
  {
    id: "scoping",
    title: "Scoping",
    setting: "The CFO's note says 'use AI for all of finance.' A steering meeting wants a plan.",
    start: "a",
    nodes: {
      a: {
        prompt: "How do you respond to the scope?",
        choices: [
          { label: "Refuse the blob. List candidate jobs and score volume, complexity, measurability, and readiness.", next: "b", score: 2, coach: "Strong. Qualification is the work. 'All of finance' cannot be piloted." },
          { label: "Propose month-end reconciliation because the team already logs time, and say what you still need to check.", next: "b", score: 1, coach: "A concrete candidate is better than a platform. Say you are testing it against the four criteria, not crowning it." },
          { label: "Agree to a finance copilot that covers close, payables, and planning.", next: "b", score: 0, coach: "You accepted an unbounded scope. Every later slip will be blamed on the model." },
        ],
      },
      b: {
        prompt: "They want a savings number for the CFO this week.",
        choices: [
          { label: "You will qualify this week. You will not invent ROI. The baseline comes before the number.", next: "c", score: 2, coach: "Strong. A made-up percentage is the fastest way to lose the room in month two." },
          { label: "Offer a range clearly labeled unknown until the baseline exists.", next: "c", score: 1, coach: "Honest, and easy for someone to screenshot without the label. Prefer no number over a fuzzy one." },
          { label: "Put a large productivity gain on the slide so the project gets funded.", next: "c", score: 0, coach: "That number will become the target, and you will not have a denominator. Do not do this." },
        ],
      },
      c: {
        prompt: "What is the first slice?",
        choices: [
          { label: "One team, one entity, thirty days, success criteria written now, champion named.", next: "end", score: 2, coach: "Strong. A pilot that produces a decision." },
          { label: "One process, ninety days, criteria to be finalized in month two.", next: "end", score: 1, coach: "The slice is right and the clock is loose. Criteria after you have seen results is how every pilot 'succeeds'." },
          { label: "All entities, the full close, a kickoff next Monday.", next: "end", score: 0, coach: "That is a program, not a slice. You will still be integrating in week four." },
        ],
      },
      end: { ending: true, prompt: "Scoping complete. If you do not have a baseline method, you do not have a pilot." },
    },
  },
  {
    id: "demo",
    title: "A demo going wrong",
    setting: "Live demo. A sponsor asks for the international refund window. The model says 30 days. The policy on the table says 14.",
    start: "a",
    nodes: {
      a: {
        prompt: "You are in the room. What do you do?",
        choices: [
          { label: "Stop. Say it invented a number. Open the trace and show the clause was not in the context.", next: "b", score: 2, coach: "Strong. You taught the room how to debug, and you did not bluff." },
          { label: "Say you want to check the policy, and read the clause out loud before anyone moves on.", next: "b", score: 1, coach: "Honest. Do the trace as well if you can, so the failure has a cause and not only a correction." },
          { label: "Repeat 30 days more confidently and move to the next question.", next: "b", score: 0, coach: "You spent the trust you needed for the real rollout. Sponsors remember the bluff." },
        ],
      },
      b: {
        prompt: "The sponsor asks whether AI works at all.",
        choices: [
          { label: "Separate retrieval from generation. Commit to a golden set before another demo.", next: "c", score: 2, coach: "Strong. One failure with a cause is not a verdict on the technology. A second demo without a test set is." },
          { label: "Add the policy section to the prompt and retry this question now.", next: "c", score: 1, coach: "A fair experiment if you narrate it as a hypothesis. Do not treat one retry as proof." },
          { label: "Switch to a larger model on the spot.", next: "c", score: 0, coach: "A bigger model still invents when the clause is missing. You changed the wrong layer." },
        ],
      },
      c: {
        prompt: "After the meeting, what do you do the same day?",
        choices: [
          { label: "Add the question to the eval set, with 30 days as a forbidden answer and 14 days as required.", next: "end", score: 2, coach: "Strong. The embarrassment became a regression test." },
          { label: "Email an apology and schedule a polished demo.", next: "end", score: 1, coach: "The apology is fine. Without the new test, the polished demo can fail the same way." },
          { label: "Avoid that sponsor until the next quarterly review.", next: "end", score: 0, coach: "Silence confirms the bluff. Go back with the trace and the test." },
        ],
      },
      end: { ending: true, prompt: "Demo complete. A failed demo you explain is worth more than a lucky one." },
    },
  },
  {
    id: "security",
    title: "Security review",
    setting: "A bank wants a briefing agent that reads account data, inbound email, and news. Someone asks if it can email the client. A reviewer is in the room.",
    start: "a",
    nodes: {
      a: {
        prompt: "They ask about emailing the briefing. How do you answer?",
        choices: [
          { label: "Name the trifecta. Private data, untrusted mail and news, and a send. Recommend a draft a human sends.", next: "b", score: 2, coach: "Strong. You put the control on the action, not on a sentence in the prompt." },
          { label: "Ask which identity the agent would use, and propose the banker's own entitlements.", next: "b", score: 1, coach: "Necessary, and not sufficient. Identity does not remove the send. Say both." },
          { label: "Ask for a service account so the demo does not fail permissions.", next: "b", score: 0, coach: "You just requested a new superuser. Reviews stall here for good reasons." },
        ],
      },
      b: {
        prompt: "They want several popular community MCP servers installed this week.",
        choices: [
          { label: "Review each server. Read-only first. Exercise it with no model attached. No unreviewed server in production.", next: "c", score: 2, coach: "Strong. A server is a door. Popular is not the same as reviewed." },
          { label: "Allowlist one server in a sandbox tenant and report what it can call.", next: "c", score: 1, coach: "A reasonable first step if the sandbox data is fake. Do not skip the report." },
          { label: "Install them. They are open source, so they are safe.", next: "c", score: 0, coach: "Open source means you can read it, not that you did. A tool description can also carry instructions." },
        ],
      },
      c: {
        prompt: "What do you say about logging?",
        choices: [
          { label: "Log tool calls, who approved, and retention that matches the data class. Offer a red-team hour with their team.", next: "end", score: 2, coach: "Strong. You invited them into the evidence instead of asking them to trust you." },
          { label: "Log full prompts in the application database with the same access as the app admins.", next: "end", score: 1, coach: "Better than silence. Say who can read the logs. Prompts will contain customer data." },
          { label: "Skip logs so sensitive data is not stored.", next: "end", score: 0, coach: "Unlogged tool calls turn the first incident into an argument. Restrict log access. Do not skip the log." },
        ],
      },
      end: { ending: true, prompt: "Review complete. The architecture has to hold on the day the prompt fails." },
    },
  },
  {
    id: "readout",
    title: "Executive readout",
    setting: "Day 30. The pilot team is faster than the baseline. Week 1 was slower. The CFO is in the room.",
    start: "a",
    nodes: {
      a: {
        prompt: "How do you open?",
        choices: [
          { label: "Baseline, the criteria you agreed, the result, and the failures that remain.", next: "b", score: 2, coach: "Strong. You respected the decision the pilot was supposed to produce." },
          { label: "A happy-path demo, then the numbers if asked.", next: "b", score: 1, coach: "The demo is memorable and easy to over-read. Lead with the comparison to baseline." },
          { label: "The number of licenses assigned and a quote from a fan.", next: "b", score: 0, coach: "Seats and a quote are not an outcome. The CFO asked for a decision." },
        ],
      },
      b: {
        prompt: "The CFO points at the slow first week.",
        choices: [
          { label: "Explain the J-curve with the citation, show the weekly series, and show rework, not just speed.", next: "c", score: 2, coach: "Strong. Brynjolfsson, Rock, and Syverson described this pattern. Your series is the evidence, the paper is the warning you should have given up front." },
          { label: "Say the team was learning and you will look again next month.", next: "c", score: 1, coach: "True and thin. Bring the weekly numbers, or it sounds like a delay." },
          { label: "Show only week 4.", next: "c", score: 0, coach: "Hiding the dip ends the program the moment someone else plots it." },
        ],
      },
      c: {
        prompt: "What do you ask for?",
        choices: [
          { label: "A named owner, the runbook already handed over, and a decision on what would justify a second slice.", next: "end", score: 2, coach: "Strong. Expansion is earned, and the first slice has to survive you." },
          { label: "More licenses for the same team.", next: "end", score: 1, coach: "Maybe, if use is real. Say which workflow is full, not which contract is undersold." },
          { label: "Permission to start three new use cases next week.", next: "end", score: 0, coach: "The first slice is not stable yet. Hunting the next shiny case is how the first one dies." },
        ],
      },
      end: { ending: true, prompt: "Readout complete. Leave the failures on the page. That is what makes the wins believable." },
    },
  },
];

export function renderSimulator(root, state, onDone) {
  root.innerHTML = `
    <div class="wrap">
      <p class="kicker">Practice</p>
      <h1>Customer engagement simulator</h1>
      <p class="lede">Five branching conversations. Pick a response, read the coaching, and move on. Scores save in this browser. Harborline is fictional. Nothing here is a transcript of a real customer.</p>
      <div class="module-grid" id="sim-list"></div>
      <div id="sim-play"></div>
    </div>`;
  const list = root.querySelector("#sim-list");
  const play = root.querySelector("#sim-play");
  for (const scenario of scenarios) {
    const saved = state.sims[scenario.id];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.style.textAlign = "left";
    card.innerHTML = `<p class="kicker">${esc(scenario.title)}</p><p>${esc(scenario.setting)}</p><p class="scorechip">${saved ? `Best ${saved.score}/${saved.max}` : "Not played"}</p>`;
    card.addEventListener("click", () => start(scenario));
    list.appendChild(card);
  }

  function start(scenario) {
    let nodeId = scenario.start;
    let score = 0;
    let max = 0;
    const log = [];
    const draw = () => {
      const node = scenario.nodes[nodeId];
      if (node.ending) {
        onDone(scenario.id, score, max);
        play.innerHTML = `<article class="panel"><h2>${esc(scenario.title)}</h2><p>${esc(node.prompt)}</p><p class="stat">${score}/${max}<span>This run. Best score is kept.</span></p>${log.map((line) => `<div class="callout"><strong>${line.score}/2</strong> — ${esc(line.coach)}</div>`).join("")}</article>`;
        play.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const last = log[log.length - 1];
      const coach = last ? `<div class="callout"><strong>${last.score}/2</strong> — ${esc(last.coach)}</div>` : "";
      play.innerHTML = `${coach}<article class="panel scenario"><h2>${esc(scenario.title)}</h2><p class="note">Score so far ${score}/${max}</p><p>${esc(node.prompt)}</p>${node.choices.map((c, i) => `<button type="button" data-i="${i}">${esc(c.label)}</button>`).join("")}</article>`;
      play.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
        const choice = node.choices[Number(btn.dataset.i)];
        score += choice.score;
        max += 2;
        log.push(choice);
        nodeId = choice.next;
        draw();
      }));
    };
    draw();
  }
}
