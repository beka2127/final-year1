import React, { createContext, useContext } from 'react';
import { Route } from 'react-router-dom';

const LanguageContext = createContext('en');

const translations = {
  'Akufada Microfinance BI': 'አኩፋዳ ማይክሮፋይናንስ BI',
  'Akufada BI': 'አኩፋዳ BI',
  'Akufada Microfinance': 'አኩፋዳ ማይክሮፋይናንስ',
  'Sign In to Akufada BI': 'ወደ አኩፋዳ BI ይግቡ',
  'Username': 'የተጠቃሚ ስም',
  'Password': 'የይለፍ ቃል',
  'Login': 'ግባ',
  'Logout': 'ውጣ',
  'Dark mode': 'ጨለማ ገጽታ',
  'Light mode': 'ብርሃን ገጽታ',
  'Switch to light mode': 'ወደ ብርሃን ገጽታ ቀይር',
  'Switch to dark mode': 'ወደ ጨለማ ገጽታ ቀይር',
  'Dashboard': 'ዳሽቦርድ',
  'Branch dashboard': 'የቅርንጫፍ ዳሽቦርድ',
  'Executive dashboard': 'የአስፈፃሚ ዳሽቦርድ',
  'HR dashboard': 'የHR ዳሽቦርድ',
  'Branch performance': 'የቅርንጫፍ አፈጻጸም',
  'Daily metrics': 'ዕለታዊ መለኪያዎች',
  'Dispersed loans': 'የተሰራጩ ብድሮች',
  'Branch reminders': 'የቅርንጫፍ ማስታወሻዎች',
  'Reminders': 'ማስታወሻዎች',
  'Trends & activity': 'አዝማሚያዎች እና እንቅስቃሴ',
  'Insights': 'ግንዛቤዎች',
  'Performance insights': 'የአፈጻጸም ግንዛቤዎች',
  'Overdue loans': 'ጊዜ ያለፉ ብድሮች',
  'Reports': 'ሪፖርቶች',
  'User accounts': 'የተጠቃሚ መለያዎች',
  'Branches': 'ቅርንጫፎች',
  'Branch management': 'የቅርንጫፍ አስተዳደር',
  'Roles': 'ሚናዎች',
  'Role management': 'የሚና አስተዳደር',
  'Logs': 'መዝገቦች',
  'Activity logs': 'የእንቅስቃሴ መዝገቦች',
  'Executive suite': 'የአስፈፃሚ ክፍል',
  'Organization performance': 'የድርጅት አፈጻጸም',
  'People operations': 'የሰው ኃይል አስተዳደር',
  'HR Workspace': 'የHR የሥራ ቦታ',
  'Manage your people and locations': 'ሰራተኞችን እና ቦታዎችን ያስተዳድሩ',
  'Branch operations': 'የቅርንጫፍ ሥራዎች',
  'Manager workspace': 'የአስተዳዳሪ የሥራ ቦታ',
  'Daily reporting and loan follow-up': 'ዕለታዊ ሪፖርት እና የብድር ክትትል',
  'Live reporting': 'ቀጥታ ሪፖርት',
  'Refresh': 'አድስ',
  'Refresh data': 'ውሂብ አድስ',
  'Daily View': 'ዕለታዊ እይታ',
  'Annual Summary': 'ዓመታዊ ማጠቃለያ',
  'Export CSV': 'CSV ላክ',
  'Branch:': 'ቅርንጫፍ፦',
  'Select Date:': 'ቀን ይምረጡ፦',
  'Select Fiscal Year:': 'የበጀት ዓመት ይምረጡ፦',
  'All Branches (Global)': 'ሁሉም ቅርንጫፎች (አጠቃላይ)',
  'Total Net Savings': 'ጠቅላላ የተጣራ ቁጠባ',
  'Total Disbursed Loans': 'ጠቅላላ የተሰራጩ ብድሮች',
  'Active Savers': 'ንቁ ቆጣቢዎች',
  'Loan Clients': 'የብድር ደንበኞች',
  'Outstanding loans': 'ያልተከፈሉ ብድሮች',
  'Past 30 days': 'ከ30 ቀናት በላይ',
  'Overdue amount': 'ጊዜ ያለፈበት መጠን',
  'Overdue loans need follow-up': 'ጊዜ ያለፉ ብድሮች ክትትል ይፈልጋሉ',
  'Review overdue records': 'ጊዜ ያለፉ መዝገቦችን ይመልከቱ',
  'Administrator reminders': 'የአስተዳዳሪ ማስታወሻዎች',
  'Messages shared with your branch': 'ከቅርንጫፍዎ ጋር የተጋሩ መልዕክቶች',
  'View all': 'ሁሉንም ይመልከቱ',
  'No reminders from your administrator.': 'ከአስተዳዳሪዎ ምንም ማስታወሻ የለም።',
  'Submit daily branch metrics': 'የቅርንጫፍ ዕለታዊ መለኪያዎችን ያስገቡ',
  'Record your daily savings, clients, and lending activity.': 'ዕለታዊ ቁጠባዎን፣ ደንበኞችዎን እና የብድር እንቅስቃሴዎን ይመዝግቡ።',
  'Import daily metrics from Excel': 'ዕለታዊ መለኪያዎችን ከExcel ያስገቡ',
  'Choose an .xlsx or .xls file to fill in the form.': 'ቅጹን ለመሙላት .xlsx ወይም .xls ፋይል ይምረጡ።',
  'Processing...': 'በማስኬድ ላይ...',
  'Browse': 'ይፈልጉ',
  'Reporting date': 'የሪፖርት ቀን',
  'Save metrics': 'መለኪያዎችን ያስቀምጡ',
  'Submit': 'ያስገቡ',
  'Saving plan': 'የቁጠባ ዕቅድ',
  'Net savings': 'የተጣራ ቁጠባ',
  'Saver plan': 'የቆጣቢ ዕቅድ',
  'Net saver count': 'የተጣራ ቆጣቢ ብዛት',
  'Loan disbursement plan': 'የብድር ስርጭት ዕቅድ',
  'Loan disbursed': 'የተሰራጨ ብድር',
  'Loan client plan': 'የብድር ደንበኛ ዕቅድ',
  'Loan client count': 'የብድር ደንበኛ ብዛት',
  'Loading branch workspace...': 'የቅርንጫፍ የሥራ ቦታን በመጫን ላይ...',
  'Loading BI Dashboard...': 'የBI ዳሽቦርድን በመጫን ላይ...',
  'Loading HR Portal...': 'የHR ፖርታልን በመጫን ላይ...',
  'Loading...': 'በመጫን ላይ...',
  'Total staff': 'ጠቅላላ ሰራተኞች',
  'Active accounts': 'ንቁ መለያዎች',
  'Access roles': 'የመዳረሻ ሚናዎች',
  'Team overview': 'የቡድን አጠቃላይ እይታ',
  'Staff distribution by role': 'የሰራተኞች ስርጭት በሚና',
  'Manage roles': 'ሚናዎችን ያስተዳድሩ',
  'Your registered locations': 'የተመዘገቡ ቦታዎችዎ',
  'Add branch': 'ቅርንጫፍ ያክሉ',
  'System activity': 'የስርዓት እንቅስቃሴ',
  'Quick tip': 'ፈጣን ምክር',
  'Create a branch before assigning staff to it.': 'ሰራተኛን ከመመደብዎ በፊት ቅርንጫፍ ይፍጠሩ።',
  'Review sign-ins and recorded activity by user, IP address, action, and time.': 'የመግቢያዎችን እና እንቅስቃሴዎችን በተጠቃሚ፣ IP አድራሻ፣ ድርጊት እና ሰዓት ይመልከቱ።',
  'Manage staff access, roles, and branch locations.': 'የሰራተኞችን መዳረሻ፣ ሚናዎች እና የቅርንጫፍ ቦታዎችን ያስተዳድሩ።',
  'Refresh dashboard data': 'የዳሽቦርድ ውሂብን አድስ',
  'Branch savings & lending': 'የቅርንጫፍ ቁጠባ እና ብድር',
  'Interactive comparison in ETB': 'በETB የተደረገ ተለዋዋጭ ንጽጽር',
  'Branch target health': 'የቅርንጫፍ ዒላማ ሁኔታ',
  'Branches grouped by target achievement': 'ቅርንጫፎች በዒላማ ስኬት የተመደቡ',
  'Savings & loan trends': 'የቁጠባ እና ብድር አዝማሚያዎች',
  'Customer activity': 'የደንበኛ እንቅስቃሴ',
  'Savers and loan clients across recent periods': 'በቅርብ ጊዜያት ያሉ ቆጣቢዎች እና የብድር ደንበኞች',
  'Activity by branch': 'እንቅስቃሴ በቅርንጫፍ',
  'Compare customer counts across the selected reporting period': 'በተመረጠው የሪፖርት ጊዜ የደንበኞችን ብዛት ያወዳድሩ',
  'No branch metrics for this selection.': 'ለዚህ ምርጫ የቅርንጫፍ መለኪያዎች የሉም።',
  'No target data for this selection.': 'ለዚህ ምርጫ የዒላማ ውሂብ የለም።',
  'No dated metric history for this selection.': 'ለዚህ ምርጫ የቀን ያለው የመለኪያ ታሪክ የለም።',
  'No customer activity history for this selection.': 'ለዚህ ምርጫ የደንበኛ እንቅስቃሴ ታሪክ የለም።',
  'No customer data for this selection.': 'ለዚህ ምርጫ የደንበኛ ውሂብ የለም።',
  'Savings vs. Loans Disbursed (ETB)': 'ቁጠባ ከተሰራጩ ብድሮች ጋር (ETB)',
  'Savings Target Achievement %': 'የቁጠባ ዒላማ ስኬት %',
  'Ask AI': 'AI ይጠይቁ',
  'Akufada BI Assistant': 'የአኩፋዳ BI ረዳት',
  'Search users': 'ተጠቃሚዎችን ይፈልጉ',
  'Search branches': 'ቅርንጫፎችን ይፈልጉ',
  'Add user': 'ተጠቃሚ ያክሉ',
  'Create user': 'ተጠቃሚ ይፍጠሩ',
  'Edit user': 'ተጠቃሚን ያርትዑ',
  'Delete user': 'ተጠቃሚን ይሰርዙ',
  'Delete branch': 'ቅርንጫፍ ይሰርዙ',
  'First name': 'የመጀመሪያ ስም',
  'Last name': 'የአባት ስም',
  'Email': 'ኢሜይል',
  'Branch': 'ቅርንጫፍ',
  'Location': 'ቦታ',
  'Branch code': 'የቅርንጫፍ ኮድ',
  'User Role': 'የተጠቃሚ ሚና',
  'Status': 'ሁኔታ',
  'Actions': 'ድርጊቶች',
  'Save': 'አስቀምጥ',
  'Cancel': 'ሰርዝ',
  'Delete': 'ሰርዝ',
  'Edit': 'አርትዕ',
  'Update': 'አዘምን',
  'Update Password': 'የይለፍ ቃል አዘምን',
  'Enter new password': 'አዲስ የይለፍ ቃል ያስገቡ',
  'No branches yet. Add your first branch to get started.': 'እስካሁን ቅርንጫፍ የለም። ለመጀመር የመጀመሪያውን ቅርንጫፍ ያክሉ።',
  'No branches yet.': 'እስካሁን ቅርንጫፍ የለም።',
  'No users found.': 'ተጠቃሚ አልተገኘም።',
  'No users yet.': 'እስካሁን ተጠቃሚ የለም።',
  'Create a branch': 'ቅርንጫፍ ይፍጠሩ',
  'Add a branch': 'ቅርንጫፍ ያክሉ',
  'Branch name': 'የቅርንጫፍ ስም',
  'Enter branch name': 'የቅርንጫፍ ስም ያስገቡ',
  'e.g. BOL-01': 'ለምሳሌ BOL-01',
  'Invalid username or password.': 'የተጠቃሚ ስም ወይም የይለፍ ቃል ትክክል አይደለም።',
  'Could not load HR data. Check your connection and permissions.': 'የHR ውሂብን መጫን አልተቻለም። ግንኙነትዎን እና ፈቃዶችዎን ያረጋግጡ።',
  'Could not load activity logs. Check your connection and permissions.': 'የእንቅስቃሴ መዝገቦችን መጫን አልተቻለም። ግንኙነትዎን እና ፈቃዶችዎን ያረጋግጡ።',
  'No branch metrics for this selection.': 'ለዚህ ምርጫ የቅርንጫፍ መለኪያዎች የሉም።',
  'Latest reporting periods': 'የቅርብ ጊዜ የሪፖርት ጊዜያት',
  'Role:': 'ሚና፦',
  'Executive': 'አስፈፃሚ',
  'Super Admin / Executive': 'ሱፐር አስተዳዳሪ / አስፈፃሚ',
  'HR Manager': 'የHR አስተዳዳሪ',
  'Branch Officer': 'የቅርንጫፍ ባለሙያ',
  'SUPER_ADMIN': 'ሱፐር አስተዳዳሪ',
  'HR_MANAGER': 'የHR አስተዳዳሪ',
  'BRANCH_OFFICER': 'የቅርንጫፍ ባለሙያ',
  'Switch to Amharic': 'ወደ አማርኛ ቀይር',
  'Switch to English': 'ወደ እንግሊዝኛ ቀይር',
  'Branch workspace': 'የቅርንጫፍ የሥራ ቦታ',
  'Loan reminders are shared by your administrator with this branch.': 'የብድር ማስታወሻዎች በአስተዳዳሪዎ ከዚህ ቅርንጫፍ ጋር ይጋራሉ።',
  'Track branch reporting, outstanding balances, and admin updates.': 'የቅርንጫፍ ሪፖርቶችን፣ ያልተከፈሉ ቀሪ ሂሳቦችን እና የአስተዳዳሪ ዝማኔዎችን ይከታተሉ።',
  'Loan register': 'የብድር መዝገብ',
  'Outstanding balances are flagged when more than 30 days old.': 'ከ30 ቀናት በላይ የቆዩ ቀሪ ሂሳቦች ምልክት ይደረግባቸዋል።',
  'Settled': 'ተከፍሏል',
  'No outstanding loan records yet.': 'እስካሁን ያልተከፈለ የብድር መዝገብ የለም።',
  'Update loan record': 'የብድር መዝገብን አዘምን',
  'Add dispersed loan': 'የተሰራጨ ብድር ጨምር',
  'Enter the outstanding, unreturned balance and its original disbursement date.': 'ያልተመለሰውን ቀሪ ሂሳብ እና የመጀመሪያ የብድር ስርጭት ቀን ያስገቡ።',
  'Reference (optional)': 'ማጣቀሻ (አማራጭ)',
  'Internal loan reference': 'የውስጥ የብድር ማጣቀሻ',
  'Saving...': 'በማስቀመጥ ላይ...',
  'Save changes': 'ለውጦችን አስቀምጥ',
  'Add loan record': 'የብድር መዝገብ ጨምር',
  'Broadcasts for your branch': 'ለቅርንጫፍዎ የተላኩ ማስታወቂያዎች',
  'Branch notice': 'የቅርንጫፍ ማስታወቂያ',
  'There are no active reminders for this branch.': 'ለዚህ ቅርንጫፍ ንቁ ማስታወሻዎች የሉም።',
  'System-wide operational performance and business intelligence.': 'የስርዓቱ አጠቃላይ የሥራ አፈጻጸም እና የንግድ መረጃ።',
  'Charts respond to the branch, date, and period filters.': 'ገበታዎቹ ለቅርንጫፍ፣ ቀን እና ጊዜ ማጣሪያዎች ምላሽ ይሰጣሉ።',
  'Loading charts...': 'ገበታዎችን በመጫን ላይ...',
  'No branch records found for selected timeframe.': 'ለተመረጠው ጊዜ የቅርንጫፍ መዝገቦች አልተገኙም።',
  'Branch Performance Health Matrix': 'የቅርንጫፍ አፈጻጸም ሁኔታ ሰንጠረዥ',
  'Operational status breakdown across savings and loan targets': 'በቁጠባ እና በብድር ዒላማዎች ላይ የሥራ ሁኔታ ዝርዝር',
  'No metrics data to render health matrix.': 'የሁኔታ ሰንጠረዡን ለማሳየት የመለኪያ ውሂብ የለም።',
  'Rule-Based AI Insights & Suggestions': 'በሕግ ላይ የተመሰረቱ የAI ግንዛቤዎች እና ምክረ ሐሳቦች',
  'Dynamically calculated budget recommendations rounded to the nearest 5%': 'በተለዋዋጭ የተሰሉ የበጀት ምክረ ሐሳቦች ወደ ቅርቡ 5% ተጠጋግተዋል',
  'No data available for insights.': 'ለግንዛቤዎች የሚገኝ ውሂብ የለም።',
  'Savings Plan': 'የቁጠባ ዕቅድ',
  'Loan Plan': 'የብድር ዕቅድ',
  'Overdue loan register': 'የጊዜ ያለፉ ብድሮች መዝገብ',
  'Outstanding balances older than 30 days': 'ከ30 ቀናት በላይ የቆዩ ያልተከፈሉ ቀሪ ሂሳቦች',
  'All branches': 'ሁሉም ቅርንጫፎች',
  'No overdue loans for this selection.': 'ለዚህ ምርጫ ጊዜ ያለፈባቸው ብድሮች የሉም።',
  'Send a branch reminder': 'የቅርንጫፍ ማስታወሻ ይላኩ',
  'The assigned branch staff will see this notice when they sign in.': 'የተመደቡት የቅርንጫፍ ሰራተኞች ሲገቡ ይህን ማስታወቂያ ያያሉ።',
  'Select a branch': 'ቅርንጫፍ ይምረጡ',
  'e.g. Follow up on overdue loans': 'ለምሳሌ፦ ጊዜ ያለፉ ብድሮችን ይከታተሉ',
  'Write an actionable follow-up reminder...': 'ሊፈጸም የሚችል የክትትል ማስታወሻ ይጻፉ...',
  'Recent branch reminders': 'የቅርብ ጊዜ የቅርንጫፍ ማስታወሻዎች',
  'Messages sent to branch teams': 'ለቅርንጫፍ ቡድኖች የተላኩ መልዕክቶች',
  'No branch reminders have been sent yet.': 'እስካሁን የቅርንጫፍ ማስታወሻዎች አልተላኩም።',
  'Period': 'ጊዜ',
  'Net Saving': 'የተጣራ ቁጠባ',
  'Savings Target %': 'የቁጠባ ዒላማ %',
  'Loan Disbursed': 'የተሰራጨ ብድር',
  'Loan Target %': 'የብድር ዒላማ %',
  'Total Active Savers': 'ጠቅላላ ንቁ ቆጣቢዎች',
  'Total Loan Clients': 'ጠቅላላ የብድር ደንበኞች',
  'Review': 'ይገምግሙ',
  'Active': 'ንቁ',
  'Global / no branch': 'አጠቃላይ / ቅርንጫፍ የለም',
  'Account Active': 'መለያው ንቁ ነው',
  'Reset Password': 'የይለፍ ቃል ዳግም ያዘጋጁ',
  'First Name': 'የመጀመሪያ ስም',
  'Last Name': 'የአባት ስም',
  'Assigned Branch': 'የተመደበበት ቅርንጫፍ',
  'No activity has been recorded yet.': 'እስካሁን ምንም እንቅስቃሴ አልተመዘገበም።',
  'Password does not meet all security requirements.': 'የይለፍ ቃሉ ሁሉንም የደህንነት መስፈርቶች አያሟላም።',
  'Could not create user.': 'ተጠቃሚውን መፍጠር አልተቻለም።',
  'Account created for': 'መለያ የተፈጠረለት',
  'Daily metrics submitted successfully.': 'ዕለታዊ መለኪያዎች በተሳካ ሁኔታ ቀርበዋል።',
  'Excel file read and form fields populated.': 'የExcel ፋይሉ ተነቧል እና የቅጹ መስኮች ተሞልተዋል።',
  'Outstanding loan record updated.': 'ያልተከፈለ የብድር መዝገብ ታድሷል።',
  'Outstanding loan record added.': 'ያልተከፈለ የብድር መዝገብ ተጨምሯል።',
  'Loan record deleted.': 'የብድር መዝገቡ ተሰርዟል።',
  'Reminder sent to the selected branch.': 'ማስታወሻው ለተመረጠው ቅርንጫፍ ተልኳል።',
  'Reminder updated.': 'ማስታወሻው ታድሷል።',
  'Reminder deleted.': 'ማስታወሻው ተሰርዟል።',
  'New password does not meet all security requirements.': 'አዲሱ የይለፍ ቃል ሁሉንም የደህንነት መስፈርቶች አያሟላም።',
  'Updated': 'ታድሷል',
  'details': 'ዝርዝሮች',
  'Password updated for': 'የይለፍ ቃል ታድሷል ለ',
  'User': 'ተጠቃሚ',
  'removed permanently.': 'በቋሚነት ተወግዷል።',
  'Added': 'ተጨምሯል',
  'was deleted.': 'ተሰርዟል።',
  'Delete this loan record? Use the settled option to keep a record of repaid loans.': 'ይህን የብድር መዝገብ ይሰርዙ? የተከፈሉ ብድሮችን ለመመዝገብ የተከፈለውን አማራጭ ይጠቀሙ።',
  'Hello! Ask me anything about your branch metrics or financial performance.': 'ሰላም! ስለ ቅርንጫፍ መለኪያዎችዎ ወይም የገንዘብ አፈጻጸምዎ ማንኛውንም ጥያቄ ይጠይቁኝ።',
  'Sorry, the AI service could not process your request. Please try again shortly.': 'ይቅርታ፣ የAI አገልግሎቱ ጥያቄዎን ማስኬድ አልቻለም። እባክዎ ከጥቂት ጊዜ በኋላ ይሞክሩ።',
  'Analyzing performance data...': 'የአፈጻጸም ውሂብን በመተንተን ላይ...',
  'e.g. What is the total net savings?': 'ለምሳሌ፦ ጠቅላላ የተጣራ ቁጠባው ስንት ነው?',
  'Send': 'ላክ',
  'Internal loan reference': 'የውስጥ የብድር ማጣቀሻ',
  'Hello': 'ሰላም',
  'Branch Summaries': 'የቅርንጫፍ ማጠቃለያዎች',
  'Saving plan (ETB)': 'የቁጠባ ዕቅድ (ETB)',
  'Net savings (ETB)': 'የተጣራ ቁጠባ (ETB)',
  'Saver plan (count)': 'የቆጣቢ ዕቅድ (ብዛት)',
  'Net saver count': 'የተጣራ ቆጣቢ ብዛት',
  'Loan disbursement plan (ETB)': 'የብድር ስርጭት ዕቅድ (ETB)',
  'Loan disbursed (ETB)': 'የተሰራጨ ብድር (ETB)',
  'Loan client plan': 'የብድር ደንበኛ ዕቅድ',
  'Loan client count': 'የብድር ደንበኛ ብዛት',
  'Submit metrics': 'መለኪያዎችን ያስገቡ',
  'Executive dashboard pages': 'የአስፈፃሚ ዳሽቦርድ ገጾች',
  'Branch dashboard pages': 'የቅርንጫፍ ዳሽቦርድ ገጾች',
  'HR dashboard sections': 'የHR ዳሽቦርድ ክፍሎች',
  'No target data for this selection.': 'ለዚህ ምርጫ የዒላማ ውሂብ የለም።',
  'Savings Target Achievement %': 'የቁጠባ ዒላማ ስኬት %',
  'Comparison of liquidity collected versus total loans issued across branches': 'በቅርንጫፎች የተሰበሰበ ፈሳሽ ገንዘብ ከተሰጡ ብድሮች ጋር ንጽጽር',
  'No branch records found for selected timeframe.': 'ለተመረጠው ጊዜ የቅርንጫፍ መዝገቦች አልተገኙም።',
  'Manage team': 'ቡድኑን ያስተዳድሩ',
  'Manage roles': 'ሚናዎችን ያስተዳድሩ',
  'Executive Admin': 'አስፈፃሚ አስተዳዳሪ',
  'Create account': 'መለያ ይፍጠሩ',
  'Add user': 'ተጠቃሚ ያክሉ',
  'User accounts': 'የተጠቃሚ መለያዎች',
  'Search users...': 'ተጠቃሚዎችን ይፈልጉ...',
  'Search branches...': 'ቅርንጫፎችን ይፈልጉ...',
  'No users match your search.': 'ከፍለጋዎ ጋር የሚዛመዱ ተጠቃሚዎች የሉም።',
  'No activity logs found.': 'የእንቅስቃሴ መዝገቦች አልተገኙም።',
  'Create user account': 'የተጠቃሚ መለያ ይፍጠሩ',
  'Edit user account': 'የተጠቃሚ መለያን ያርትዑ',
  'Create branch': 'ቅርንጫፍ ይፍጠሩ',
  'Edit branch': 'ቅርንጫፍን ያርትዑ',
  'No users have been added yet.': 'እስካሁን ተጠቃሚዎች አልተጨመሩም።',
  'No branch reminders have been sent yet.': 'እስካሁን የቅርንጫፍ ማስታወሻዎች አልተላኩም።',
};

const wordTranslations = {
  Dashboard: 'ዳሽቦርድ', Branch: 'ቅርንጫፍ', Branches: 'ቅርንጫፎች',
  Savings: 'ቁጠባ', Saving: 'ቁጠባ', Loan: 'ብድር', Loans: 'ብድሮች',
  User: 'ተጠቃሚ', Users: 'ተጠቃሚዎች', Role: 'ሚና', Name: 'ስም',
  Date: 'ቀን', Amount: 'መጠን', Total: 'ጠቅላላ', Net: 'የተጣራ',
  Active: 'ንቁ', Inactive: 'የቦዘነ', Status: 'ሁኔታ', Actions: 'ድርጊቶች',
  Search: 'ፈልግ', Add: 'ጨምር', Edit: 'አርትዕ', Delete: 'ሰርዝ',
  Save: 'አስቀምጥ', Cancel: 'ሰርዝ', Submit: 'አስገባ',
  Refresh: 'አድስ', Loading: 'በመጫን ላይ', Report: 'ሪፖርት',
  Reports: 'ሪፖርቶች', Password: 'የይለፍ ቃል', Username: 'የተጠቃሚ ስም',
  Location: 'ቦታ', Branches: 'ቅርንጫፎች', Client: 'ደንበኛ',
  Clients: 'ደንበኞች', Count: 'ብዛት', Plan: 'ዕቅድ', Target: 'ዒላማ',
  Achievement: 'ስኬት', Performance: 'አፈጻጸም', Activity: 'እንቅስቃሴ',
  Overview: 'አጠቃላይ እይታ', Reminder: 'ማስታወሻ', Reminders: 'ማስታወሻዎች',
  Insights: 'ግንዛቤዎች', Trends: 'አዝማሚያዎች', Annual: 'ዓመታዊ',
  Daily: 'ዕለታዊ', View: 'እይታ', Export: 'ላክ', Branches: 'ቅርንጫፎች',
  Loan: 'ብድር', Overdue: 'ጊዜ ያለፈ', Amount: 'መጠን',
  Manager: 'አስተዳዳሪ', Workspace: 'የሥራ ቦታ', Operations: 'ሥራዎች',
  Reporting: 'ሪፖርት', Disbursed: 'የተሰራጨ', Disbursement: 'ስርጭት',
  Outstanding: 'ያልተከፈለ', Settled: 'ተከፍሏል', Records: 'መዝገቦች',
  Record: 'መዝገብ', Plan: 'ዕቅድ', Metric: 'መለኪያ', Metrics: 'መለኪያዎች',
  Period: 'ጊዜ', Fiscal: 'የበጀት', Year: 'ዓመት', Select: 'ይምረጡ',
  All: 'ሁሉም', Global: 'አጠቃላይ', Notice: 'ማስታወቂያ', Administrator: 'አስተዳዳሪ',
  Administrator: 'አስተዳዳሪ', Reminder: 'ማስታወሻ', Sent: 'ተልኳል',
  Recent: 'የቅርብ ጊዜ', Team: 'ቡድን', Staff: 'ሰራተኞች',
  First: 'የመጀመሪያ', Last: 'የአባት', Email: 'ኢሜይል',
  Assigned: 'የተመደበ', Account: 'መለያ', Reset: 'ዳግም አዘጋጅ',
  Charts: 'ገበታዎች', Interactive: 'ተለዋዋጭ', Comparison: 'ንጽጽር',
  Target: 'ዒላማ', Health: 'ሁኔታ', Grouped: 'የተመደቡ',
  Trends: 'አዝማሚያዎች', Customer: 'ደንበኛ', Across: 'በ',
  Selected: 'የተመረጠ', Activity: 'እንቅስቃሴ', Dated: 'ቀን ያለው',
  History: 'ታሪክ', Available: 'የሚገኝ', Yet: 'እስካሁን',
  Analysis: 'ትንተና', Data: 'ውሂብ', Loading: 'በመጫን ላይ',
  Status: 'ሁኔታ', Please: 'እባክዎ', Try: 'ይሞክሩ', Again: 'እንደገና',
  Enter: 'ያስገቡ', Optional: 'አማራጭ', Internal: 'የውስጥ',
  Reference: 'ማጣቀሻ', Branch: 'ቅርንጫፍ', Notice: 'ማስታወቂያ',
};

function translate(value) {
  if (typeof value !== 'string' || !value) return value;
  const leading = value.match(/^\s*/)?.[0] || '';
  const trailing = value.match(/\s*$/)?.[0] || '';
  const core = value.slice(leading.length, value.length - trailing.length || undefined);
  if (translations[core]) return `${leading}${translations[core]}${trailing}`;

  const requiredMarker = core.match(/^(.*?)\s+\*$/);
  if (requiredMarker && translations[requiredMarker[1]]) {
    return `${leading}${translations[requiredMarker[1]]} *${trailing}`;
  }

  const translated = core.replace(/[A-Za-z][A-Za-z'-]*/g, (word) => translations[word] || wordTranslations[word] || word);
  return `${leading}${translated}${trailing}`;
}

const localizedComponentTypes = new WeakMap();
const localizedComponents = new WeakSet();

function localizeNode(node, language, fallbackKey) {
  if (typeof node === 'string') return language === 'am' ? translate(node) : node;
  if (Array.isArray(node)) {
    return node.map((child, index) => localizeNode(child, language, child?.key ?? index));
  }
  if (!React.isValidElement(node)) return node;

  const props = {};
  Object.entries(node.props).forEach(([key, value]) => {
    if (key === 'children' || key === 'element') {
      props[key] = localizeNode(value, language);
    } else if (
      language === 'am'
      && ['placeholder', 'title', 'aria-label', 'alt', 'label', 'description'].includes(key)
      && typeof value === 'string'
    ) {
      props[key] = translate(value);
    } else {
      props[key] = value;
    }
  });

  let type = node.type;
  if (
    typeof type === 'function'
    && type !== LocalizedContent
    && type !== Route
    && !localizedComponents.has(type)
  ) {
    if (!localizedComponentTypes.has(type)) {
      const Original = type;
      const LocalizedComponent = function LocalizedComponent(componentProps) {
        const currentLanguage = useContext(LanguageContext);
        return localizeNode(Original(componentProps), currentLanguage);
      };
      LocalizedComponent.displayName = `Localized(${type.displayName || type.name || 'Component'})`;
      localizedComponentTypes.set(type, LocalizedComponent);
      localizedComponents.add(LocalizedComponent);
    }
    type = localizedComponentTypes.get(type);
  }

  const key = node.key ?? fallbackKey;
  return React.createElement(type, key === undefined ? props : { ...props, key });
}

export function LanguageProvider({ language, children }) {
  return (
    <LanguageContext.Provider value={language}>
      {children}
    </LanguageContext.Provider>
  );
}

export function LocalizedContent({ children }) {
  const language = useContext(LanguageContext);
  return localizeNode(children, language);
}
