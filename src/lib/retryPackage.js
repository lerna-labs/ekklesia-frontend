/**
 * What the vote dialog does next for a package, from the status the server
 * reports for it.
 *
 *   confirmed  the vote landed, so show the receipt
 *   submit     signed and not yet sent, so call `/submit`
 *   sign       still waiting for this signature
 *   wait       being sent to the voting head now
 *   redraft    terminal and not recorded, so draft and sign a new package
 *   check      status unknown, so ask the server again
 *
 * @param {string|null|undefined} status
 * @returns {'confirmed'|'submit'|'sign'|'wait'|'redraft'|'check'}
 */
export function retryAction(status) {
  switch (status) {
    case 'hydra-confirmed':
      return 'confirmed';
    case 'awaiting-submission':
      return 'submit';
    case 'draft':
    case 'awaiting-signatures':
      return 'sign';
    case 'broker-submitted':
      return 'wait';
    case 'failed':
    case 'abandoned':
    case 'cancelled':
      return 'redraft';
    default:
      return 'check';
  }
}
