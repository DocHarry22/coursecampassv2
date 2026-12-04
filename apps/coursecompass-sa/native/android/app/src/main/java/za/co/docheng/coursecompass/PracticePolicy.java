package za.co.docheng.coursecompass;
/** Deterministic boundary for the offline fictional practice app. */
public final class PracticePolicy {
 private PracticePolicy() {}
 public static boolean allowedActivity(String appPackage,String targetPackage,String targetClass){return "za.co.docheng.coursecompass".equals(appPackage)&&appPackage.equals(targetPackage)&&(appPackage+".PracticeActivity").equals(targetClass);}
 public static String value(String hint){if(hint==null)return null;switch(hint){case "givenNames":return "Demo";case "surname":return "Learner";case "contactEmail":return "demo@example.test";case "programmeCode":return "DEMO-ENG";case "campus":return "Demo campus";case "intake":return "Simulation intake";case "householdIncome":return "120000";default:return null;}}
 public static String label(String hint){switch(hint){case "givenNames":return "Legal given names";case "surname":return "Surname";case "contactEmail":return "Personal email";case "programmeCode":return "Programme code";case "campus":return "Campus";case "intake":return "Intake";case "householdIncome":return "Annual gross household income (rand)";default:return "Complete this field yourself";}}
}
