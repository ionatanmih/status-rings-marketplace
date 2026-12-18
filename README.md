# status-rings

A Claude Code mod that adds a bar above the prompt box:

- rings for context window fill and the 5-hour and 7-day usage limits (a dash until the first response, and off a subscription)
- prompt cache: warm with minutes left (5 minutes or 1 hour, as the API reported), or cold
- a Master prompt button that rewrites the draft in the box into a stronger, more ambitious prompt using Sonnet and puts it back in the box for you to read before sending

The bar reads Claude Code's own figures and calls no model. Only the Master prompt button does.

## Install

    /plugin marketplace add ionatanmih/status-rings-marketplace
    /plugin install status-rings@status-rings-marketplace
