import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthSettings } from "@shared/types";
import { useTranslation } from "@/hooks/useTranslation";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";

import { baseUrls } from "@/lib/constants";
import { useGlobalContext } from "@/context/GlobalContext";

interface SignupFormProps extends React.ComponentPropsWithoutRef<"form"> {
  authConfig: AuthSettings;
  onClose: () => void;
  onSwitchToLogin?: () => void;
}

const signupSchema = z.object({
  username: z
    .string()
    .min(2, { message: "Username must be at least 2 characters" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

export function SignupForm({
  authConfig,
  onClose,
  onSwitchToLogin,
  className,
  ...props
}: SignupFormProps) {
  const translation = useTranslation();
  const { changeUser } = useGlobalContext();
  const form = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      // register expects multipart/form-data (username, email, password,
      // optional photo) and returns { access_token }.
      const body = new FormData();
      body.append("username", data.username);
      body.append("email", data.email);
      body.append("password", data.password);

      const response = await fetch(
        `${baseUrls.API}/api/user-management/register`,
        { method: "POST", body },
      );
      const result = await response.json();

      if (!response.ok || result.error) {
        form.setError("email", {
          message: result.error || "Registration failed",
        });
        return;
      }

      onClose();
      if (result.access_token) {
        changeUser(result.access_token);
      }
    } catch (error) {
      console.error("Error:", error);
    }
  });

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit}
        className={cn("flex flex-col gap-6", className)}
        {...props}
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-bold">
            {translation("Create an account")}
          </h1>
          <p className="text-balance text-sm text-muted-foreground">
            {translation("Enter your details below to create your account")}
          </p>
        </div>

        <div className="grid gap-6">
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{translation("Username")}</FormLabel>
                <FormControl>
                  <Input id="username" type="text" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{translation("Password")}</FormLabel>
                <FormControl>
                  <Input id="password" type="password" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full">
            {translation("Sign up")}
          </Button>
        </div>

        <div className="text-center text-sm">
          {translation("Already have an account?")}{" "}
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={onSwitchToLogin}
          >
            {translation("Login")}
          </button>
        </div>
      </form>
    </Form>
  );
}
