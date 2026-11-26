// "in_progress" -> "In Progress", "feature_request" -> "Feature Request"
const humanize = (value = '') =>
  String(value)
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

module.exports = { humanize };
