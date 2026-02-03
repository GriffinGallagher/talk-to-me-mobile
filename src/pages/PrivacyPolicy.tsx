import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Shield, Database, Share2, Trash2, Lock, Mail } from "lucide-react";

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <div className="screen-container">
      <div className="flex flex-col max-w-2xl mx-auto w-full h-full">
        {/* Header: TLKD in line with title */}
        <div className="flex items-center gap-4 mb-4 flex-shrink-0">
          <span className="app-name flex-shrink-0">TLKD</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold font-display text-foreground">
            Privacy Policy
          </h1>
        </div>

        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="prose prose-sm dark:prose-invert max-w-none text-foreground space-y-6 pb-8">
            <p className="text-muted-foreground text-sm">
              Last updated: February 1, 2025
            </p>

            <p className="text-muted-foreground text-sm leading-relaxed">
              <strong className="text-foreground app-name">TLKD</strong> ("we," "our," or "the app") is a video dating app. This Privacy Policy explains how we collect, use, disclose, and protect your information when you use our service. By using <span className="app-name">TLKD</span>, you agree to this policy.
            </p>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Database className="w-5 h-5 text-primary" />
                1. Information We Collect
              </h2>
              
              <h3 className="text-base font-medium text-foreground mt-4 mb-2">1.1 Account and identity</h3>
              <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Phone number</strong> – Used to create your account and for verification.</li>
                <li><strong className="text-foreground">Email</strong> – If you provide it (e.g., for account recovery).</li>
                <li><strong className="text-foreground">Authentication data</strong> – Account credentials and session information managed by our authentication provider.</li>
              </ul>

              <h3 className="text-base font-medium text-foreground mt-4 mb-2">1.2 Profile information</h3>
              <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Name</strong> – First name you choose to display.</li>
                <li><strong className="text-foreground">Age</strong> – To enforce age requirements and matching preferences.</li>
                <li><strong className="text-foreground">Gender and sexual orientation</strong> – As you choose to provide, for matching and filters.</li>
                <li><strong className="text-foreground">Location</strong> – City and state/region you select (not precise GPS).</li>
                <li><strong className="text-foreground">University</strong> – If you choose to use university-based features.</li>
                <li><strong className="text-foreground">Age preferences</strong> – Minimum and maximum age for matches.</li>
                <li><strong className="text-foreground">Profile photos</strong> – Images you upload for your profile.</li>
              </ul>

              <h3 className="text-base font-medium text-foreground mt-4 mb-2">1.3 Usage and activity</h3>
              <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Likes, blocks, and reports</strong> – Who you like, block, or report, and related reasons or notes.</li>
                <li><strong className="text-foreground">Call requests and video calls</strong> – That you sent or received a request, call timing, and call-related metadata (e.g., duration); we do not record or store video/audio content of calls.</li>
                <li><strong className="text-foreground">Queue and matching activity</strong> – Which queue (local, national, university) you use and related matching data.</li>
              </ul>

              <h3 className="text-base font-medium text-foreground mt-4 mb-2">1.4 Technical and device data</h3>
              <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Device and browser</strong> – Type, operating system, and similar technical data needed to run the app.</li>
                <li><strong className="text-foreground">Log data</strong> – IP address, access times, and similar data for security and operation of the service.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                2. How We Use Your Information
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                We use the information we collect to:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Provide the service</strong> – Create and manage your account, show profiles, enable video calls, and run matching and queues.</li>
                <li><strong className="text-foreground">Safety and integrity</strong> – Enforce our terms, handle reports and blocks, prevent abuse, and protect users.</li>
                <li><strong className="text-foreground">Support</strong> – Respond to your requests and troubleshoot issues.</li>
                <li><strong className="text-foreground">Improvement</strong> – Understand how the app is used (in aggregated or anonymized form where possible) to improve features and performance.</li>
                <li><strong className="text-foreground">Legal and security</strong> – Comply with law, respond to valid legal process, and protect our and our users' rights and safety.</li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                <strong className="text-foreground">We do not sell your personal information.</strong>
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                3. Legal Bases (for users in the EEA/UK)
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                Where applicable law requires a legal basis:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Contract</strong> – Processing needed to provide the app and perform our contract with you.</li>
                <li><strong className="text-foreground">Legitimate interests</strong> – Safety, security, fraud prevention, and improving our service, where balanced against your rights.</li>
                <li><strong className="text-foreground">Consent</strong> – Where we ask for your consent (e.g., for optional features or marketing). You may withdraw consent at any time.</li>
                <li><strong className="text-foreground">Legal obligation</strong> – Where we must process data to comply with law.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-primary" />
                4. Sharing and Disclosure
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                We may share your information only in these situations:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Service providers</strong> – With vendors that help us run the app (e.g., hosting, authentication, video infrastructure), under strict confidentiality and data-processing terms.</li>
                <li><strong className="text-foreground">Other users</strong> – As necessary to provide the service (e.g., your chosen profile details and photos to other users in the app, in line with your settings).</li>
                <li><strong className="text-foreground">Legal and safety</strong> – When required by law, or when we reasonably believe disclosure is necessary to protect rights, safety, or property, or to respond to valid legal process (e.g., subpoena, court order).</li>
                <li><strong className="text-foreground">Business transfers</strong> – In connection with a merger, sale, or other transfer of our business or assets, with continued protection of your information under this policy.</li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                We do not share your personal information with third parties for their marketing. <strong className="text-foreground">We do not sell your personal information.</strong>
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                5. Data Retention
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Active accounts</strong> – We keep your data while your account is active and as needed to provide the service and comply with law.</li>
                <li><strong className="text-foreground">After account closure</strong> – We retain data only as long as necessary for safety, legal, and legitimate business purposes (e.g., handling reports, disputes, or legal holds). After that, we delete or anonymize your data.</li>
                <li><strong className="text-foreground">Backups and systems</strong> – Deletion may take effect across all systems and backups within a reasonable period.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-primary" />
                6. Your Rights and Choices
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                Depending on where you live, you may have the right to:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Access</strong> – Request a copy of the personal information we hold about you.</li>
                <li><strong className="text-foreground">Correction</strong> – Request correction of inaccurate or incomplete data (you can also update much of this in your profile and settings).</li>
                <li><strong className="text-foreground">Deletion</strong> – Request deletion of your personal information, subject to legal and legitimate retention needs.</li>
                <li><strong className="text-foreground">Portability</strong> – Request a copy of your data in a structured, machine-readable format where technically feasible.</li>
                <li><strong className="text-foreground">Restriction / objection</strong> – In some jurisdictions, restrict or object to certain processing.</li>
                <li><strong className="text-foreground">Withdraw consent</strong> – Where processing is based on consent, withdraw it at any time.</li>
                <li><strong className="text-foreground">Complaint</strong> – Lodge a complaint with a supervisory authority in your country.</li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                To exercise these rights, contact us using the details in <strong className="text-foreground">Section 11</strong>. We will respond within the time required by applicable law. We may need to verify your identity before processing your request.
              </p>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                <strong className="text-foreground">Account deletion:</strong> You can delete your account in the app (e.g., via Settings). That will trigger deletion of your data in line with this policy and our retention practices.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                7. Security
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                We use technical and organizational measures (including encryption, access controls, and secure infrastructure) to protect your data against unauthorized access, loss, or misuse. No system is completely secure; we encourage you to use a strong password and keep your login details private.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                8. Children
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                <span className="app-name">TLKD</span> is not intended for anyone under 18. We do not knowingly collect personal information from anyone under 18. If you believe we have collected information from a minor, please contact us and we will delete it.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                9. International Transfers
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Our service and service providers may operate in countries other than yours. Where we transfer data from the EEA, UK, or other regions with strict data protection laws, we use appropriate safeguards (e.g., standard contractual clauses or other approved mechanisms) to protect your information.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                10. Changes to This Policy
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                We may update this Privacy Policy from time to time. We will post the updated policy in the app or on our website and update the "Last updated" date. If changes are significant, we may notify you by email or through the app. Continued use of <span className="app-name">TLKD</span> after changes constitutes acceptance of the updated policy.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                11. Contact Us
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                For privacy questions, requests, or complaints:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
                <li><strong className="text-foreground">Email:</strong> support@tlkd.com</li>
                <li><strong className="text-foreground">Address:</strong> [INSERT YOUR BUSINESS/OPERATOR ADDRESS]</li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                If you are in the EEA/UK, you may also have the right to contact your local data protection authority.
              </p>
            </section>

            <p className="text-muted-foreground text-xs italic mt-6">
              This privacy policy is intended to be clear and compliant with common privacy laws. It does not create any contractual rights beyond what is required by applicable law.
            </p>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
