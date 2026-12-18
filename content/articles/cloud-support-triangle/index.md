+++
title = "The Cloud-Support Triangle: Service, Network, and Evidence"
description = "A practical framework for diagnosing cloud service issues across the customer, network, and support stack."
date = 2027-01-01T09:00:00+05:30
draft = true
scheduled_publish = true
publishing_id = "cloud-support-triangle-2027"
linkedin_text = "Cloud troubleshooting becomes much faster when teams stop debating blame and start separating service, network, and evidence. This is the practical triangle I use for enterprise support work."
+++

## Why a cloud incident feels harder than it is

Cloud incidents often arrive as a fuzzy customer outcome: a queue is unavailable, a store cannot connect, or an application feels slow. The first instinct is to point at the provider, the device, or the network. The more useful starting point is to separate three questions.

1. Is the service behaving correctly?
2. Is traffic reaching it reliably?
3. What evidence proves or disproves each side of the question?

## Separate the layers

Start with the customer-visible state, then check the service state and the network path independently. A successful API response does not prove an entire workflow is healthy. A packet capture does not prove that an application is configured correctly.

The goal is not to find one universal source of truth. It is to build a small set of observations that narrow the possible causes.

## Evidence should answer one question

Useful evidence has a purpose:

- Service logs show application behavior.
- DNS records show name resolution.
- Routing and firewall results show where traffic can move.
- Browser or application traces show the user's experience.
- Reproductions show whether the failure is consistent.

Every observation should be tied to a time, source, and next decision.

## A practical support sequence

1. Define the affected outcome in measurable terms.
2. Reproduce or verify the issue if it is safe to do so.
3. Check the service control plane and recent changes.
4. Trace DNS, routing, firewall policy, and endpoint state.
5. Preserve evidence in one shared timeline.
6. Name the owner for the next experiment.

## The leadership lesson

Fast support is not faster guessing. It is faster isolation. The team that maintains a shared evidence trail spends less time defending assumptions and more time closing the customer problem.
