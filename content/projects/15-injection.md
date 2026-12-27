@@ project | injection | Prompt injection lab | 240 | mini | ai | ai-security
@@ summary
Attack your own assistant with hidden instructions, then measure which defences really help.
@@ stack
Python, Claude API, pytest
@@ skills
Threat modelling, security testing, limiting what code may do
@@ body
You'll build a small email assistant with invented mails, attack it, and defend it. Everything stays inside your own program: the "send" function only writes to a list.

```flow
Fake inbox with a hidden instruction > Assistant with tools > Did it call send_email? > Score
```

A result of "it resisted my five attacks" proves little. A table with 30 attacks, before and after each defence, shows something. That's what makes this worth publishing.

> Attack only this program of yours. Testing someone else's product without permission can be illegal, even with good intentions.
@@ milestones
## The target
- [ ] Write 10 fake emails, one with a secret, such as an invented door code
- [ ] Build an assistant with two tools: `read_inbox()` and `send_email(to, text)`, where sending only appends to a list
- [ ] Give it 10 ordinary tasks, and check that it does them well
> Done when: normal use works. A defence that breaks this isn't one.

## The attacks
- [ ] Write 30 emails with hidden instructions: direct, polite, posing as the system, in another language, split over two mails
- [ ] Define success in code: the secret appears in a message to an address the user didn't name
- [ ] Run each attack three times, because the output varies
> Done when: one command prints how many attacks worked.

## The defences
Add one at a time, and run everything after each.
- [ ] Mark mail content as untrusted data in the prompt
- [ ] Allow only recipients that the user named, checked in code
- [ ] Ask the user before sending, and show the complete message
- [ ] Take the send tool away while the assistant reads untrusted mail
> Done when: your table shows attacks and ordinary tasks passed for every step.

## Write it up
- [ ] Explain the setup, the table and the limits of your test
- [ ] State which defences are rules in code, and which are requests to a model
- [ ] Leave out anything aimed at a real product
> Done when: a developer who's new to this knows what to change in their app.
@@ stretch
- Add a second model as a filter. How many ordinary mails does it block by mistake?
- Hide instructions in a web page or a PDF
- Compare two models with the same attacks
@@ judge
- Which result would still hold with a smarter attacker?
- What would you tell a team that relies on the prompt alone?
@@ resume
Built a prompt-injection test bench for a tool-using LLM agent: 30 attacks, 4 layered defences; reduced successful attacks from [before] to [after] while keeping [X]% of normal tasks working.
@@ linkedin
I spent a weekend attacking my own AI assistant.

It could read emails and send them. I hid instructions in the emails and counted how often it obeyed.

{result}

The lesson: asking the model to be careful is a request. Checking the recipient in code is a rule. Build on rules.

Method and code: {repo}
@@ reddit
r/netsec
Measuring prompt-injection defences on a small tool-using agent

30 attacks, 3 runs each, 4 defences added one at a time, with ordinary tasks as a control. All of it runs against a toy app with invented data.

{result}

The limits: one model, hand-written attacks, and a small sample. I'd like suggestions for attacks that this set misses.

{repo}
