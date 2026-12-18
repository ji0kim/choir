# 010 Notifications

Status: Skeleton

## Purpose

Send a later notice to a specific member. The Role tab is the address list: each saved profile is one person.

## Known notes

- Profile rows store `member_id`, first name, last name, part, role, and `is_active`.
- Gender is written when a profile save succeeds.
- There is no notification screen, sender, or delivery channel in the app.

## Open questions

- Which channel sends the notice: email, a phone message, or an in-app list?
- Does a notice go to one member, one part, or every active row?
- Who is allowed to send it?

## Acceptance

These checks follow from the Role tab. Delivery details stay open.

- AC-010-01: A saved Role row can be addressed by `member_id`.
- AC-010-02: An inactive row is not treated as a current recipient.
