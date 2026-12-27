// Compatibility for consumers of the old local marketing helper.
// The authoritative contact and privacy are now obtained from /api/public-profile.
const site = require('../public/site-content.json')
const {profileReady}=require('./public-profile')
module.exports={site,siteBookingReady:profileReady}
