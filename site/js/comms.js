import { esc } from "./util.js";
import { saveDrill } from "./progress.js";

const must = new Set([
  "What outcome would make this a clear win for you?",
  "Walk me through how this gets done today, start to finish.",
  "Where are the documents or data this work depends on, and who controls access?",
  "Who will actually use this day to day?",
  "What must this never do, or never touch?",
  "How will we know it worked? What number, measured today, and what target?",
  "Who decides whether this moves from pilot to production, and what do they need to see?",
  "What could make this fail, even if the technology works?",
]);

export const mustAsks = [...must];

const groups = [
  ["Business outcome", [
    "What outcome would make this a clear win for you?",
    "Why does this matter now, rather than six months from now?",
    "What happens if nothing changes?",
    "Is this about doing the same work faster, or changing how the work gets done?",
    "Who feels the pain most? Whose day gets better if this works?",
  ]],
  ["Current workflow", [
    "Walk me through how this gets done today, start to finish.",
    "Where does the work get stuck, or wait on someone?",
    "Which steps need judgement, and which are mechanical?",
    "How long does one case take? How many cases a week?",
    "What do people do when the normal path breaks?",
  ]],
  ["Data and access", [
    "Where are the documents or data this work depends on, and who controls access?",
    "How current is it? Who updates it, and how often?",
    "Are there conflicting versions? Which one is the source of truth?",
    "Is any of it sensitive, export-controlled, or restricted to certain people?",
    "Can we get a sample, even a small anonymised one, in the first two weeks?",
  ]],
  ["Users", [
    "Who will actually use this day to day?",
    "How do they like to work now? In which tools?",
    "What would make them trust it? What would make them stop using it after a week?",
    "Who will train them, and who answers their questions after we leave?",
  ]],
  ["Constraints", [
    "What must this never do, or never touch?",
    "Where is the model allowed to run, and where is the data allowed to go?",
    "Who reviews new tools before they can be used? How long does that take?",
    "Are there audit or record-keeping requirements for the answers it gives?",
    "Are there actions it must never take without a person approving?",
  ]],
  ["Success metrics", [
    "How will we know it worked? What number, measured today, and what target?",
    "What is the baseline? Is it recorded, or do we need to measure it?",
    "What quality bar is acceptable? Is a wrong answer worse than a slow one?",
    "What result would make you say this is not worth continuing?",
  ]],
  ["Decision and stakeholders", [
    "Who decides whether this moves from pilot to production, and what do they need to see?",
    "Who else has a vote, formally or informally?",
    "Who is likely to be sceptical, and what are they right to worry about?",
    "What budget covers this, and when does it get decided?",
  ]],
  ["Risk", [
    "What could make this fail, even if the technology works?",
    "Have you tried something like this before? What happened?",
    "What would a bad outcome look like for your team?",
    "If this depends on IT or a data owner, what is your read on how that goes?",
  ]],
];

const probes = [
  ["We want to be more efficient.", "Vague word", "Efficient at what, specifically?"],
  ["It needs to be accurate.", "Vague standard", "Accurate compared to what? To your best analyst today?"],
  ["People don't trust AI.", "Generalisation", "Which people? What happened that made them feel that way?"],
  ["IT will never approve it.", "Mind reading", "What would IT need to see to say yes?"],
  ["We have to move fast.", "Necessity", "What happens if we take two extra weeks to get the data right?"],
  ["The process is broken.", "A noun hiding an activity", "Which step breaks, and what does it look like when it does?"],
  ["Leadership wants AI.", "Unspecified source", "Who specifically, and what do they want it to do?"],
  ["It's too slow.", "Missing comparison", "Slower than what? How long is acceptable?"],
  ["We'll know it's working when people use it.", "Unmeasurable", "How will we count use, and how would we tell use from value?"],
  ["We tried this before and it failed.", "Cause unclear", "What specifically failed? The tool, the data, or adoption?"],
  ["It should just understand our documents.", "Unspecified verb", "Understand how? Pull out a fact, summarise, or answer with a citation?"],
];

const rewrites = [
  ["That's out of scope.", "That's a good idea for phase two. For this pilot, adding it would move something we already committed. Do you want to trade that?"],
  ["We can't do that by Friday.", "Friday works if we drop the other item. If that item stays, the earliest honest date is the one you name. Which do you prefer?"],
  ["Sure, we'll try to fit it in.", "Let me tell you what it costs. I'll send the options today and you pick."],
  ["You keep changing the requirements.", "The requirements have shifted since kickoff. That is normal as we learn. Can we freeze scope for the readout?"],
  ["It's not my decision.", "The decision sits with a named person. I'll bring them both options in writing."],
  ["I'll do my best.", "I can commit to a specific thing by a specific date. Beyond that I would be guessing."],
];

export const drills = [
  {
    id: "ciso",
    title: "The sceptical security lead",
    setup: "First security review for a pilot that answers questions from internal engineering documents. This person has seen AI pilots and expects hand-waving.",
    opening: "Every vendor tells me their AI is secure. Why should I believe this one is any different?",
    goal: "Earn a real review. Offer specifics, not reassurance.",
    model: "You shouldn't believe it because I say so. You're right to be sceptical. Let me tell you what I'd want reviewed if I were in your chair. Where the data goes and where it's stored. Who can see the answers, and whether that respects the access controls on the source documents. What gets logged. And what happens if someone tries to get the system to reveal something it shouldn't. I've written those up as a one-page data flow. Can we walk through it, and you tell me what I've missed?",
    notes: ["Agreeing with the scepticism removes the sales feeling. Offering their review agenda shows you understand the job. Asking what you missed makes them a partner.", "Do not say it is completely secure. Do not get technical until they set the depth.", "Harder: they mention a previous leak. Acknowledge it without asking for details, and ask which control would have prevented it."],
  },
  {
    id: "friday",
    title: "An exec wants the whole process by Friday",
    setup: "A senior leader wants a fully autonomous agent on an entire process, by the end of the week.",
    opening: "I want this thing running the whole process end to end. No humans in the loop. And I want it by Friday.",
    goal: "Respect the ambition. Land a first step that can succeed. Keep them as an ally.",
    model: "Running the whole process is the right destination. I will not bet your reputation on a Friday demo of the whole thing. By Friday I can have it drafting the first output, with your team checking it. Over the next few weeks we measure how often it is right, and we remove checks as that evidence earns trust. Which step hurts most today? Let's start there.",
    notes: ["Pace the ambition, then lead to stages. The closing question turns energy into a choice.", "Do not say it is impossible, and do not agree to Friday and hope.", "Harder: their boss promised a board an autonomous system this quarter. Acknowledge the pressure and offer a staged story they can tell."],
  },
  {
    id: "scope",
    title: "Scope creep from a friendly champion",
    setup: "Week two. The director who fought for the pilot asks for one more connection.",
    opening: "While you're in there, could you also hook it up to the CRM? Should be easy, right?",
    goal: "Keep the warmth, protect the pilot, and turn the ask into a decision.",
    model: "I'd love to connect the CRM. It would make the answers more useful. The catch is an access approval from IT and real integration work. If we do it now, the evaluation we planned slips. Two options. We put the CRM on the phase-two list and I write up what it needs. Or we swap it in now and we agree the readout is about something other than that evaluation. What do you want?",
    notes: ["Warmth first, because this person is an ally. Name the hidden dependency. Give real options.", "Do not say sure. Do not argue with 'should be easy.' Replace it with what is actually involved.", "Harder: they call it a favour between you. Stay friendly and still name the trade-off."],
  },
  {
    id: "hallucination",
    title: "The demo invents a section",
    setup: "Live demo. The assistant cites a policy section that does not exist. A leader notices.",
    opening: "That section number. I don't think that exists. Did it just make that up?",
    goal: "Be honest immediately, stay calm, and show the control.",
    model: "Yes. I think it did. That's a hallucination, and I'm glad you caught it. Let me check. There is no such section. In the production version, every citation is checked against the source before anyone sees it. If the section does not exist, the answer is held and flagged. That check is not on in this demo build. It should have been. I'll show you this exact question with the check on, in the follow-up.",
    notes: ["Confirm what they saw. Name the failure. Own it if the check was actually off. Do not claim a fix you do not have.", "Do not say it is close. Do not defend the answer.", "Harder: they ask how to trust anything it says. Trust it for a reviewed draft. Do not trust it for an unchecked decision."],
  },
  {
    id: "access",
    title: "IT blocks the data",
    setup: "Week two. Access to the document store has not arrived. You are on a call with the project lead and an IT manager.",
    opening: "We can't just give an outside tool access to that repository. There are controls.",
    goal: "Find the real blocker and a smaller safe path. Keep both people with you.",
    model: "Understood, and I agree there should be controls. Which control is the concern: where the data is processed, who can see it, or how access is logged? If we met that control, for example by running inside your environment, using a read-only account, or starting from a small approved sample, would that change the answer? Who else has to sign?",
    notes: ["Agree with the need for controls. One precise question turns a wall into a list. The conditional question tests for a path without pushing.", "Do not escalate over them in the first meeting. Do not treat them as the obstacle in front of the project lead.", "Harder: they say the queue is next month. Ask what sets priority and who can change it."],
  },
  {
    id: "engineer",
    title: "The customer engineer feels replaced",
    setup: "A senior engineer on their side built an earlier in-house tool. They have been quiet.",
    opening: "We already built something like this. I don't see why we need outside people to redo it.",
    goal: "Make them a co-owner. Respect what they built.",
    model: "I'd like to see what you built. You know where this workflow breaks, and I don't. What did it do well, and where did it hit limits? I'm not here to replace it. I'm here to help get this, or the next version, into daily use, and then hand it over. Would you pair with me on the next piece?",
    notes: ["Curiosity before critique. Ask what worked before what failed. Name the handover.", "Do not explain why your approach is better. Do not praise what you have not seen.", "Harder: they say the last visitors took the work and left a mess. Ask what a good handover looks like to them."],
  },
  {
    id: "budget",
    title: "The budget is cut mid-pilot",
    setup: "Week three of four. The sponsor says the next phase is unfunded.",
    opening: "Bad news. Finance cut the AI budget. I don't think we can fund the next phase.",
    goal: "Learn the shape of the cut. Finish the learning. Offer a smaller path or a clean pause.",
    model: "Thanks for telling me straight. Is this a cut across AI work, or this project specifically? Let's finish this week so you have a clear answer on whether it works. Then I can bring a smaller next phase, with the cost spelled out. If the answer is to pause, I'll document what we built and learned so your team can pick it up. Would that help?",
    notes: ["Thank them for candour. Ask how wide the cut is before you propose. Offer a smaller option and a clean pause.", "Do not discount on the spot. Do not argue about AI in general.", "Harder: they say leadership has lost interest. Ask what would bring interest back, and whether the success criteria still matter."],
  },
  {
    id: "chatgpt",
    title: "Why not a general chatbot?",
    setup: "An exec at a readout.",
    opening: "Why don't we just give everyone a general chatbot? It's cheaper and it's already there.",
    goal: "Take the question seriously. Name the difference for this workflow. Do not sound defensive.",
    model: "For a lot of individual tasks, a general assistant is the right tool, and people should use it. The difference here is three things. It has to answer from your approved documents and show which one. It has to sit in the system your team already uses. And we have to measure quality on a shared test set, not on one person's lucky day. If those three do not matter here, a general tool might be enough. Do they?",
    notes: ["Concede what is true. Three concrete differences. Hand the judgement back.", "Do not knock the other product. Do not say RAG or orchestration unless they ask, and then define it.", "Harder: a competitor claims an off-the-shelf chatbot did it. Ask what that competitor measured."],
  },
  {
    id: "delay",
    title: "The date slips",
    setup: "A key integration will take two weeks longer. Tell the sponsor before they hear it elsewhere.",
    opening: "So, are we still on track for the demo on the fifteenth?",
    goal: "Say no first. Give the cause, a new date you believe, and a choice.",
    model: "No, we're not, and I wanted you to hear it from me. The integration is taking longer because of a cause you can name. My estimate is two weeks later. I am doing two specific things about it. We can still show the working part on the fifteenth, and the full integration on the new date. Would a partial demo be useful, or would you rather wait?",
    notes: ["Answer no first. Own it. Do not bury the news under good news, and do not blame another team.", "Do not offer a date you do not believe. If you are unsure, say what you need in order to be sure.", "Harder: they say you told them last week it was fine. Own the communication miss and say how you will update them from here."],
  },
  {
    id: "production",
    title: "Close the pilot into a production decision",
    setup: "The pilot met its bar. The sponsor and the operations lead who would own production are in the room.",
    opening: "This looks good. So what happens next?",
    goal: "Turn a good feeling into a decision with owners, criteria, and dates.",
    model: "Here is what I would propose. Three steps. A defined rollout with a named team and a duration. A handover to the operations lead, with a runbook you write together. A review against the success criteria on a date. I need two decisions today: approval for that scope, and a named production owner. Does that match how you would want to take it on?",
    notes: ["Steps, decisions, and the future owner in the conversation. Do not end with let us know.", "Say what is still missing before you call it production-ready.", "Harder: the operations lead says nobody told them they would own it. Acknowledge that and propose a handover they help design."],
  },
];

const rubric = [
  ["Pace first", "Jumped to your point or corrected them", "Acknowledged them briefly", "Named what was true for them, in their words, before you moved"],
  ["Clarity", "Rambling, jargon, buried point", "Understandable, a bit long", "Point first, plain words, about as long as the question"],
  ["Commitments", "Soon, we'll try, vague scope", "Some specifics", "A named owner, a date, a scope, and a measure"],
  ["Trade-offs", "Yes or no, with no trade-off", "Named a trade-off", "Named the trade-off and offered two or three real options"],
  ["Honesty", "Overpromised, dodged, or pushed past a no", "Mostly straight", "Named limits and bad news. A no stayed a no"],
  ["Composure", "Rushed, filler, a rising tone", "Mostly steady", "Calm pace, pauses on purpose"],
];

function script(text) {
  return `<blockquote class="script">${esc(text)}</blockquote>`;
}

export function renderComms(root, state) {
  state.drills = state.drills || {};
  root.innerHTML = `
    <div class="wrap prose">
      <p class="kicker">Practice</p>
      <h1>Communication drills</h1>
      <p class="lede">The conversations that decide an engagement: discovery, scope, limits, a broken demo, and the readout. Say the true thing clearly, check that you both mean the same thing, and leave a no as a no.</p>
      <p>Pacing means saying what is already true for the other person before you move. Precision questions (what specifically, compared to what, how will we know) turn vague lines into commitments. Soft language keeps the conversation open. It is not a way past a refusal.</p>
      <nav class="row" aria-label="Drill sections">
        <a class="btn" href="#/comms">Questions</a>
        <a class="btn" href="#/comms/scope">Scope</a>
        <a class="btn" href="#/comms/limits">Limits and demos</a>
        <a class="btn" href="#/comms/readout">Readout</a>
        <a class="btn" href="#/comms/roleplay">Role-plays</a>
        <a class="btn" href="#/comms/rubric">Rubric</a>
      </nav>
      <div id="comms-body"></div>
    </div>`;
  const body = root.querySelector("#comms-body");
  const page = (location.hash.split("/")[2] || "questions");
  if (page === "scope") body.innerHTML = scopePage();
  else if (page === "limits") body.innerHTML = limitsPage();
  else if (page === "readout") body.innerHTML = readoutPage();
  else if (page === "roleplay") mountRoleplays(body, state);
  else if (page === "rubric") body.innerHTML = rubricPage();
  else body.innerHTML = questionsPage();
  body.querySelectorAll("a.btn").forEach((a) => a.addEventListener("click", () => window.scrollTo(0, 0)));
}

function questionsPage() {
  const lists = groups.map(([title, items]) => `
    <h3>${esc(title)}</h3>
    <ol>${items.map((q) => `<li class="${must.has(q) ? "must" : ""}">${must.has(q) ? "<strong>Must-ask. </strong>" : ""}${esc(q)}</li>`).join("")}</ol>`).join("");
  return `
    <h2>Discovery question bank</h2>
    <p>Thirty-six questions. Eight are must-asks. If you only have twenty minutes, ask those.</p>
    <h3>Open the call</h3>
    ${script("Thanks for the time. My goal today is to understand the work as you live it, not to pitch anything. I'll ask a lot of questions about what you mean, so I don't build the wrong thing well. At the end I'll play back what I heard, and you tell me where I've got it wrong. Sound good?")}
    <h3>The eight must-asks</h3>
    <ol>${mustAsks.map((q) => `<li class="must">${esc(q)}</li>`).join("")}</ol>
    ${lists}
    <h3>Follow-up probes</h3>
    <p>Use one at a time. Three in a row feels like an interrogation.</p>
    <div class="table-wrap"><table><thead><tr><th>They say</th><th>Pattern</th><th>Probe</th></tr></thead>
      <tbody>${probes.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <h3>Play it back</h3>
    ${script("Let me play back what I heard. You want to change [task] from [baseline] to [target]. The work lives in [systems], and access sits with [owner]. The hard line is [constraint]. The person who decides on production is [name], and they will want [evidence]. Where have I got that wrong?")}
    <p>Asking where you are wrong invites a correction. Asking whether you got it right invites a polite yes.</p>`;
}

function scopePage() {
  return `
    <h2>Pushing back on scope</h2>
    <p>You will see this champion tomorrow. Protect the pilot and the relationship. Agree with the goal, name the trade-off, offer real options, and lock the choice the same day. A clear no stays a no. If they still want the larger scope after they see the trade-off, record that they chose it.</p>
    <ol>
      <li>Pace: you want this outcome. That makes sense.</li>
      <li>Name what moves: time, scope, quality, or risk.</li>
      <li>Offer two or three options, including doing it later on purpose.</li>
      <li>Lock it: which one, and a note today. Soon is not a date.</li>
    </ol>
    <h3>The champion adds a feature mid-pilot</h3>
    ${script("Adding that approval workflow now would push the accuracy testing we agreed. Option one: it is the first item for phase two, and the pilot still answers on the date we set. Option two: we swap it in, and the readout will be about usage, not quality. Which matters more for this readout?")}
    <h3>An exec adds scope in the room</h3>
    ${script("You want this to cover the new area too. We committed to the original outcome by a date, with a team. If we add the new area, the date, the team, or the depth of testing moves. I would rather we choose that than discover it. Can I bring a one-page comparison by a day you name?")}
    <h3>Can you just also</h3>
    ${script("We can. Let me check what also costs. Do you need this for the pilot decision, or once it is in production?")}
    <h3>A clear no</h3>
    ${script("No, we will not do that inside this pilot. I would rather say so than say maybe and disappoint you. What I can do is the smaller thing, and put your request at the top of the phase-two list with an estimate.")}
    <h3>Traps</h3>
    <ul>
      <li>We'll see, and we'll try, become promises in their memory. Use a date or a no.</li>
      <li>If you need time, say you will come back at a named time. Do not agree in the room and regret it.</li>
      <li>That's not in the statement of work is cold. Lead with their goal.</li>
      <li>Quietly absorbing extra work teaches them that scope is free.</li>
      <li>A trade-off is not an apology. And say and, not but.</li>
    </ul>
    <h3>Before and after</h3>
    <div class="table-wrap"><table><thead><tr><th>Before</th><th>After</th></tr></thead>
      <tbody>${rewrites.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <p>Pin your own words. Soon becomes a day. Mostly working becomes a count on the test set you agreed. The team becomes names. We'll improve accuracy becomes a move from a baseline to a target.</p>`;
}

function limitsPage() {
  const limits = [
    ["Hallucination", "The model always produces a fluent answer. It has no built-in sense of I don't know. If the answer is not in what you gave it, it can still sound right.", "Like a well-read new hire who hates saying they are unsure. Say it is an analogy.", "We treat it as a drafter whose work gets checked, not as a database."],
    ["Non-determinism", "The same question twice can produce two answers. Both may be fine, or one may be worse.", "Like two good analysts writing a summary of the same facts.", "Test it many times. One good demo does not tell you about Tuesday."],
    ["Context limits", "It can only consider so much text, and it can miss what is buried in the middle.", "Like a stack of binders: the top and bottom get read, the middle gets skimmed.", "Find the right pages and hand it those."],
    ["Freshness", "It knows its training and what you give it. A policy that changed last month is invisible until you connect the new version.", "A printed manual is only as current as its print date.", "Where does the current version live, and how does this system see it?"],
    ["Evaluation", "A few answers do not tell you how good it is. You need real cases, agreed answers, and a score you track.", "Like acceptance testing. Nobody ships on it seemed fine.", "Agree the test set before you build."],
    ["Cost and latency", "Longer and larger requests cost more and take longer. Quality, speed, and cost trade off.", "Like a courier and standard post. You pick per task.", "Measure cost per task on their volume."],
  ];
  return `
    <h2>LLM limits, in plain language</h2>
    <p>Name the limit before they find it. Do not quote a failure rate you have not measured on their data. Say you will measure it.</p>
    ${limits.map(([name, plain, analogy, line]) => `<h3>${esc(name)}</h3><p>${esc(plain)}</p><p class="note">${esc(analogy)}</p><p><strong>${esc(line)}</strong></p>`).join("")}
    <h3>Sixty seconds</h3>
    ${script("Three things to know. First, these models always give a fluent answer, even when they should not, so they can be confidently wrong. Second, they can answer the same question a bit differently each time. Third, they only know what we give them, so a stale source makes a stale answer. None of that rules them out. It tells us how to design. We ground answers in your documents and show the source. We keep a person in the loop where a mistake is costly. We build a test set from your real cases. Where in this workflow would a wrong answer be expensive?")}
    <div class="table-wrap"><table><thead><tr><th>Limit</th><th>Control</th><th>How you say it</th></tr></thead><tbody>
      <tr><td>Hallucination</td><td>Retrieval, citations, an explicit not-found, human review</td><td>Every answer shows the passage. If it cannot find one, it says so.</td></tr>
      <tr><td>Non-determinism</td><td>Repeated runs, low randomness on facts, a fixed format</td><td>We look at the worst run on the test set, not the best demo.</td></tr>
      <tr><td>Context</td><td>Retrieve sections. Summarise long history on purpose.</td><td>We pull the right sections instead of feeding it everything.</td></tr>
      <tr><td>Freshness</td><td>The source of truth, a refresh, a version label</td><td>Each answer shows which version it used.</td></tr>
      <tr><td>Unknown quality</td><td>An eval set graded by their experts</td><td>That score is the yardstick.</td></tr>
      <tr><td>Cost and latency</td><td>Routing, caching, a smaller model for easy tasks</td><td>Simple tasks go to a cheaper model.</td></tr>
      <tr><td>Risky actions</td><td>Permissions and approval before an effect</td><td>It can draft. It cannot send or change a record alone.</td></tr>
    </tbody></table></div>
    <h3>Can we trust it?</h3>
    ${script("Trust it for what? For a first draft an analyst reviews, yes. For a decision with no check, not yet, and I would not recommend it. Pick the autonomy that matches the cost of a mistake, and raise it as the evidence comes in.")}
    <h2>When the demo breaks</h2>
    <p>A broken demo is a live test. How you handle it is the production story. Rehearse the failure before you rehearse the happy path.</p>
    <ul>
      <li>Run the exact path, on the network you will use, within a few hours of the meeting.</li>
      <li>Keep a recording of the working path, and say it is a recording if you play it. Passing it off as live is a lie.</li>
      <li>Keep screenshots in order. Know the expected output of each step.</li>
      <li>Check logins before you walk in. Expired credentials are a boring, common failure.</li>
      <li>Use known-good inputs. Agree with your champion who speaks if it fails.</li>
      <li>If the build is early, say so: this is a pilot, and if it misbehaves I will show you how we catch it.</li>
    </ul>
    <h3>The first ten seconds</h3>
    ${script("That's not what we expected. Give me a moment. Here is what should have happened, and here is what we are seeing instead.")}
    <p>Then pick a move. Play the morning's recording and say it is a recording. Narrate the screenshots. If you understand the failure, show the control that would have caught it. If you do not, say you do not, and name the day you will send the cause and the change. If your champion is willing, ask them what their team saw last week. Do not put them on the spot.</p>
    <p>Do not say that's weird, it worked five minutes ago, the model is being dumb, ignore that, or this never happens. Do not sit in silence. Narrate the check. Do not blame their network in the room.</p>
    <h3>The follow-up note</h3>
    ${script("Thanks for the time. During the demo, this happened. Cause: what we found, or that we are still investigating and will confirm by a date. Fix: what changed, and the check that prevents a repeat. What is still on track, with any number we actually measured. Next steps, each with an owner and a date. The recording of the working flow is attached.")}
    `;
}

function readoutPage() {
  return `
    <h2>Five-minute exec readout</h2>
    <p>Lead with the point and the ask. One headline. Only numbers you measured. Name the risks yourself. End with one decision, one owner, and one date. Answer about as long as the question.</p>
    <div class="table-wrap"><table><thead><tr><th>Time</th><th>Part</th></tr></thead><tbody>
      <tr><td>0:00–0:30</td><td>Headline and the decision you need</td></tr>
      <tr><td>0:30–1:30</td><td>The outcome, in their words</td></tr>
      <tr><td>1:30–3:00</td><td>Evidence: baseline, result, target, what users said</td></tr>
      <tr><td>3:00–4:00</td><td>Two risks, the mitigation, and where it still fails</td></tr>
      <tr><td>4:00–5:00</td><td>Options, your recommendation, the next step</td></tr>
    </tbody></table></div>
    ${script("Thanks for the time. Here is the headline: the pilot did or did not meet the bar we agreed. I am asking you to decide whether to take the next step with this team.")}
    ${script("The goal was their outcome. Today the task takes the baseline. In the pilot it took the result. For their team that means a plain-language impact.")}
    ${script("We tested on a number of real cases from a named source, graded by named people. The metric moved from a baseline to a result, against a target. One thing we learned, including a miss.")}
    ${script("Two risks. The first, and how we are handling it. The second, who owns it, and what we need by when. Here is where quality still fails.")}
    ${script("The decision is this. Option A and what it costs. Option B and what it costs. I recommend one, because of a reason. If you agree, the next step is an action, owned by a name, by a date. What questions do you have?")}
    <h3>A fictional worked example</h3>
    <p>Meridian Logistics is invented. The numbers below are blanks on purpose. Fill them only with measurements you have.</p>
    <p>A four-week pilot drafts replies to shipment-delay enquiries from the company's policy documents. A customer-service agent reviews every draft.</p>
    ${script("The delay-response assistant met the bar we agreed at kickoff. I am asking you to decide whether we extend it to the full team for eight weeks, with a person still reviewing every reply.")}
    ${script("The goal was less time drafting delay replies, without hurting accuracy. A draft takes the baseline today. In the pilot, with the agent editing the assistant's draft, it took the pilot time. Agents spend more of the shift on the hard cases.")}
    ${script("We ran a set of real enquiries from last quarter. Two senior agents graded the drafts. Drafts accepted with minor or no edits came in at a result, against a target. The useful part, they said, was the link to the policy section. It struggled where the policy is split across documents. Retrieval for that case is being retested.")}
    ${script("Two risks. If policy changes and the index is stale, it quotes the old version. A weekly refresh and a version label are the control. Some agents were wary. The daily users are the ones who should run the buddy sessions. A person still reviews every reply because a known weakness remains.")}
    ${script("Option A: extend for eight weeks with the same human review. Option B: hold at the pilot team and fix the split-policy cases first. I recommend A if the review step keeps the risk low and you want more real cases. Next is a rollout plan from me by a date, and access confirmed by a named IT owner.")}
    <h3>Headline drill</h3>
    <p>Say each in under fifteen seconds. The pilot met the bar. The pilot missed the bar and you found the cause. The pilot is blocked on data access.</p>
    <ul>
      <li>Do not open with architecture.</li>
      <li>Do not bury the ask, or skip it.</li>
      <li>Do not list everything you built.</li>
      <li>If you missed the bar, say so in the headline and bring a recommendation.</li>
      <li>Practise with a timer.</li>
    </ul>`;
}

function mountRoleplays(body, state) {
  body.innerHTML = `
    <h2>Ten role-plays</h2>
    <p>Write your line first. It stays in this browser. Then reveal a model answer and the coaching notes. Rewrite the model answer into words you would actually say.</p>
    ${drills.map((drill, index) => `
      <article class="lab drill" id="drill-${esc(drill.id)}">
        <p class="kicker">Drill ${index + 1}</p>
        <h3>${esc(drill.title)}</h3>
        <p>${esc(drill.setup)}</p>
        <p><strong>They say.</strong> ${esc(drill.opening)}</p>
        <p><strong>Your aim.</strong> ${esc(drill.goal)}</p>
        <label class="field">Your answer
          <textarea data-drill="${esc(drill.id)}"></textarea>
        </label>
        <div class="row">
          <button type="button" data-reveal="${esc(drill.id)}">Save and show the model answer</button>
        </div>
        <div class="model" data-model="${esc(drill.id)}" hidden>
          <h3>A model answer</h3>
          <blockquote class="script"></blockquote>
          <h3>Coaching</h3>
          <ul>${drill.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        </div>
      </article>`).join("")}
    <p><a href="#/comms/rubric">Score the take on the rubric.</a></p>`;
  for (const drill of drills) {
    const saved = state.drills[drill.id] || {};
    const area = body.querySelector(`textarea[data-drill="${drill.id}"]`);
    area.value = saved.text || "";
    area.addEventListener("input", () => saveDrill(state, drill.id, area.value, false));
    const model = body.querySelector(`[data-model="${drill.id}"]`);
    model.querySelector("blockquote").textContent = drill.model;
    if (saved.revealed) model.hidden = false;
    body.querySelector(`[data-reveal="${drill.id}"]`).addEventListener("click", () => {
      const text = area.value.trim();
      if (!text) {
        area.focus();
        area.setAttribute("aria-invalid", "true");
        return;
      }
      area.removeAttribute("aria-invalid");
      saveDrill(state, drill.id, area.value, true);
      model.hidden = false;
    });
  }
}

function rubricPage() {
  return `
    <h2>Rubric</h2>
    <p>Score each criterion from 1 to 5 after you replay a take. The total is out of 30. Watch the trend across drills, not a single score.</p>
    <div class="table-wrap"><table><thead><tr><th>Criterion</th><th>1</th><th>3</th><th>5</th></tr></thead>
      <tbody>${rubric.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <h3>After a replay</h3>
    <ul>
      <li>Did you say but where and would have kept them with you?</li>
      <li>Did you apologise for a trade-off?</li>
      <li>Did you promise something you cannot keep?</li>
      <li>Did you check your understanding, or assume it?</li>
    </ul>
    <h3>How to run one</h3>
    <ol>
      <li>Read the setup. Have a partner say the opening line, or say it yourself and answer.</li>
      <li>Respond as you would in the room. Write that line in the role-play before you reveal the model answer.</li>
      <li>Stay in the scene for two to four turns, including pushback.</li>
      <li>Then coach: one thing that worked, one change, and a rewrite of the weakest line.</li>
      <li>Run it once more with that single change. One change per replay.</li>
    </ol>
    <p>Use pacing, precision, and framing so the other person can decide well. If they would say no once they understood the trade-off, your job is to make the trade-off clear.</p>`;
}
