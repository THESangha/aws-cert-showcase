+++
title = "The Incident Brief That Changes the Conversation"
description = "A concise structure for giving an incident team enough context to act."
date = 2027-01-04T09:00:00+05:30
draft = true
scheduled_publish = true
publishing_id = "support-incident-brief-2027"
linkedin_text = "A strong incident brief does more than summarize symptoms. It defines impact, evidence, uncertainty, and the next decision in a form that an entire team can use."
+++

An incident brief should shorten the distance between seeing a problem and assigning useful work. It should not be a transcript of every customer message or a collection of screenshots.

Use six fields:

- Impact
- Scope
- Timeline
- Evidence already confirmed
- Current hypotheses
- Next decision or owner

## State impact first

Describe the affected customer outcome: a queue unavailable, delayed call delivery, failed store onboarding, or degraded response time. Avoid starting with the component name.

The more precise the impact, the easier it is to choose the right severity and urgency.

## Separate facts from hypotheses

Facts are observations. Hypotheses are explanations. Keep them visually separate so the team does not mistake one for the other.

For example: "The API timeout began at 10:42" is a fact. "The timeout is caused by DNS" is a hypothesis until evidence confirms it.

## Make uncertainty explicit

Unknown information is not a failure. Unowned unknown information is a risk.

Add an owner and next check to each open question.

## Close with a decision

The end of the brief should tell the reader what happens next: who will isolate the network, which change is on hold, or what evidence must be captured before a decision.
