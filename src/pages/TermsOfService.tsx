import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, ShieldAlert, Ban } from "lucide-react";

const TermsOfService = () => {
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
            Terms of Service
          </h1>
        </div>

        <ScrollArea className="flex-1 pr-4 -mr-4">
          <div className="prose prose-sm dark:prose-invert max-w-none text-foreground space-y-6 pb-8">
            <p className="text-muted-foreground text-sm">
              Last updated: February 1, 2025
            </p>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                1. Acceptance of Terms
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                By creating an account or using <span className="app-name">TLKD</span> ("the Service," "we," "us," or "our"), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not use the Service.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                2. Eligibility
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                You must be at least 18 years old to use <span className="app-name">TLKD</span>. By using the Service, you represent and warrant that you meet this age requirement and have the legal capacity to enter into a binding agreement.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-primary" />
                3. Prohibited Content and Conduct
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                The following are strictly prohibited on <span className="app-name">TLKD</span>. Violations will result in immediate suspension or permanent ban of your account.
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li>
                  <strong className="text-foreground">Nudity.</strong> You may not display, share, or transmit any nudity or sexually explicit content in your profile photos, during video calls, or anywhere on the Service.
                </li>
                <li>
                  <strong className="text-foreground">Profanity.</strong> You may not use profanity, obscene language, or vulgar speech. Keep interactions respectful and appropriate.
                </li>
                <li>Harassment, bullying, threats, or hate speech directed at other users.</li>
                <li>Impersonation, fraud, or misrepresentation of your identity.</li>
                <li>Spam, solicitation, or commercial use of the Service without permission.</li>
                <li>Any conduct that violates applicable laws or harms other users.</li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                We reserve the right to determine, in our sole discretion, what constitutes nudity, profanity, or other prohibited conduct. Violations may result in immediate and permanent ban without prior warning.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Ban className="w-5 h-5 text-destructive" />
                4. Account Suspension and Termination
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                <strong className="text-foreground">We may suspend or permanently ban any account at any time, for any reason, or for no reason.</strong> You have no right to continued access to the Service. By using <span className="app-name">TLKD</span>, you acknowledge and agree that:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
                <li>We retain sole and absolute discretion to terminate, suspend, or restrict your access to the Service.</li>
                <li>We are not required to provide a reason for any suspension or termination.</li>
                <li>We are not required to provide notice before suspending or terminating your account.</li>
                <li>Prohibited conduct (including nudity and profanity) will result in ban. Other violations or conduct we deem inappropriate may also result in ban.</li>
                <li>
                  <strong className="text-foreground">Appeals:</strong> If you believe your account was suspended or banned in error, you may submit an appeal by emailing <strong className="text-foreground">support@tlkd.com</strong>. We will review appeals at our sole discretion and are not obligated to reinstate any account.
                </li>
              </ul>
              <p className="text-muted-foreground text-sm leading-relaxed mt-3">
                You may also delete your account at any time through the Settings. We may retain certain information as required by law or for legitimate business purposes.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                5. Your Content and Privacy
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                You retain ownership of content you post (such as profile photos), but you grant us a license to use, display, and process that content to operate the Service. Your use of the Service is also subject to our Privacy Policy. We do not sell your personal information.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                6. Video Calls and Third-Party Services
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Video calls are powered by third-party providers. You agree to comply with their terms and acceptable use policies. We are not responsible for the reliability, quality, or content of third-party services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                7. Disclaimers
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND. WE DISCLAIM ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, SECURE, OR ERROR-FREE.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                8. Limitation of Liability
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, DATA, OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY SHALL NOT EXCEED THE AMOUNT YOU PAID US, IF ANY, IN THE TWELVE MONTHS PRECEDING THE CLAIM.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                9. Changes to Terms
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                We may update these Terms of Service at any time. We will notify you of material changes by posting the updated terms in the app or via email. Your continued use of the Service after such changes constitutes acceptance of the new terms.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                10. Contact
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                For questions about these Terms of Service, contact us at <strong className="text-foreground">support@tlkd.com</strong>.
              </p>
            </section>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default TermsOfService;
