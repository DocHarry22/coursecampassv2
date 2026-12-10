package za.co.docheng.coursecompass.login;

/** Only shipped, first-party destinations can be opened. No intent or remote URL input. */
enum BrowserDestination {
    SIGN_IN("/signin-with-chatgpt?return_to=%2Flogin"),
    DASHBOARD("/dashboard"),
    SIGN_OUT("/signout-with-chatgpt?return_to=%2Flogin");

    static final String ORIGIN = "https://coursecompass-sa.thletsholo2.chatgpt.site";
    private final String path;

    BrowserDestination(String path) { this.path = path; }

    String url() { return ORIGIN + path; }
}
